use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use std::time::SystemTime;
use tauri::{AppHandle, Emitter};
use walkdir::WalkDir;

// ── Data types ────────────────────────────────────────────────────────────────

#[derive(Serialize, Clone)]
pub struct FileInfo {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub created_at: Option<u64>,
    pub modified_at: Option<u64>,
}

#[derive(Serialize, Clone)]
pub struct ScanProgress {
    pub current_file: String,
    pub total_found: usize,
    pub done: bool,
}

#[derive(Serialize, Clone)]
pub struct FileMeta {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub created_at: Option<u64>,
    pub modified_at: Option<u64>,
}

#[derive(Deserialize)]
pub struct ScanFolderEntry {
    pub path: String,
    pub allowed: i32, // 1 = allowed, 0 = blocked
}

// ── Commands ──────────────────────────────────────────────────────────────────

/// Scan a list of folders in parallel (rayon), emitting progress events back to the frontend.
/// Only paths under allowed folders that are NOT under blocked folders are returned.
/// The scan runs on a background thread so it never blocks the UI.
#[tauri::command]
async fn scan_folders_async(
    app: AppHandle,
    allowed_paths: Vec<String>,
    blocked_paths: Vec<String>,
    experimental_file_types: bool,
) -> Vec<FileInfo> {
    let handle = app.clone();

    // Collect all .pdf files across all allowed folders in parallel
    let all_files: Vec<FileInfo> = allowed_paths
        .par_iter()
        .flat_map(|folder| {
            WalkDir::new(folder)
                .follow_links(false)
                .into_iter()
                .filter_map(|e| e.ok())
                .filter(|e| {
                    if !e.file_type().is_file() {
                        return false;
                    }
                    let p = e.path().to_string_lossy();
                    let p_lower = p.to_lowercase();
                    
                    let is_pdf = p_lower.ends_with(".pdf");
                    let is_experimental = p_lower.ends_with(".epub")
                        || p_lower.ends_with(".html")
                        || p_lower.ends_with(".md")
                        || p_lower.ends_with(".txt")
                        || p_lower.ends_with(".djvu");
                    
                    if !is_pdf && (!experimental_file_types || !is_experimental) {
                        return false;
                    }

                    // Reject files under blocked paths
                    for blocked in &blocked_paths {
                        if p.starts_with(blocked.as_str()) {
                            return false;
                        }
                    }
                    true
                })
                .filter_map(|entry| {
                    let path = entry.path().to_string_lossy().into_owned();
                    let name = entry
                        .path()
                        .file_name()
                        .map(|n| n.to_string_lossy().into_owned())
                        .unwrap_or_default();
                    let meta = entry.metadata().ok()?;
                    let size_bytes = meta.len();
                    let created_at = meta
                        .created()
                        .ok()
                        .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                        .map(|d| d.as_secs());
                    let modified_at = meta
                        .modified()
                        .ok()
                        .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                        .map(|d| d.as_secs());
                    Some(FileInfo {
                        path,
                        name,
                        size_bytes,
                        created_at,
                        modified_at,
                    })
                })
                .collect::<Vec<_>>()
        })
        .collect();

    let total = all_files.len();
    let now = std::time::Instant::now();
    let mut last_emit = now;

    // Emit progress for each file (throttled to avoid flooding the frontend)
    for (i, fi) in all_files.iter().enumerate() {
        if last_emit.elapsed().as_millis() > 250 {
            let _ = handle.emit(
                "scan-progress",
                ScanProgress {
                    current_file: fi.name.clone(),
                    total_found: i + 1,
                    done: false,
                },
            );
            last_emit = std::time::Instant::now();
        }
    }

    // Final done event
    let _ = handle.emit(
        "scan-progress",
        ScanProgress {
            current_file: String::new(),
            total_found: total,
            done: true,
        },
    );

    all_files
}

/// Legacy single-folder scan (kept for backwards compat)
#[tauri::command]
fn scan_folder(path: String) -> Vec<FileInfo> {
    WalkDir::new(path)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| {
            if !e.file_type().is_file() {
                return false;
            }
            let p_lower = e.path().to_string_lossy().to_lowercase();
            p_lower.ends_with(".pdf")
                || p_lower.ends_with(".epub")
                || p_lower.ends_with(".html")
                || p_lower.ends_with(".md")
                || p_lower.ends_with(".txt")
        })
        .filter_map(|entry| {
            let meta = entry.metadata().ok()?;
            let path = entry.path().to_string_lossy().into_owned();
            let name = entry
                .path()
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default();
            let size_bytes = meta.len();
            let created_at = meta
                .created()
                .ok()
                .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                .map(|d| d.as_secs());
            let modified_at = meta
                .modified()
                .ok()
                .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                .map(|d| d.as_secs());
            Some(FileInfo {
                path,
                name,
                size_bytes,
                created_at,
                modified_at,
            })
        })
        .collect()
}

/// Get OS-level metadata for a single file (for the Properties panel)
#[tauri::command]
fn get_file_meta(path: String) -> Option<FileMeta> {
    let p = std::path::Path::new(&path);
    let meta = std::fs::metadata(p).ok()?;
    let name = p
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    let size_bytes = meta.len();
    let created_at = meta
        .created()
        .ok()
        .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
        .map(|d| d.as_secs());
    let modified_at = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
        .map(|d| d.as_secs());
    Some(FileMeta {
        path,
        name,
        size_bytes,
        created_at,
        modified_at,
    })
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn get_cli_args() -> Vec<String> {
    std::env::args().collect()
}

// ── App setup ─────────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            #[cfg(desktop)]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                let handle = app.handle().clone();
                app.deep_link().on_open_url(move |event| {
                    for url in event.urls() {
                        let path = url
                            .to_file_path()
                            .unwrap_or_default()
                            .to_string_lossy()
                            .to_string();
                        let _ = handle.emit("open-file", path);
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            scan_folder,
            scan_folders_async,
            get_file_meta,
            get_cli_args
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}