
use std::time::SystemTime;
use tauri::Emitter;
use walkdir::WalkDir;

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn get_cli_args() -> Vec<String> {
    std::env::args().collect()
}

#[derive(serde::Serialize)]
struct FileInfo {
    path: String,
    created_at: Option<u64>, // snake_case in Rust
}


#[tauri::command]
fn scan_folder(path: String) -> Vec<FileInfo> {
    WalkDir::new(path)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file()) // skip directories
        .map(|entry| {
            let path = entry.path().to_string_lossy().into_owned();
            let created_at = entry
                .metadata()
                .ok()
                .and_then(|m| m.created().ok())
                .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                .map(|d| d.as_secs());

            FileInfo { path, created_at }
        })
        .collect()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_fs::init()).setup(|app| {
            #[cfg(desktop)]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                let handle = app.handle().clone(); // ✅ clone handle for use inside closure
                app.deep_link().on_open_url(move |event| {
                    let urls = event.urls();
                    println!("Opened with: {:?}", urls);

                    // ✅ emit each file path to frontend
                    for url in urls {
                        let path = url.to_file_path()
                            .unwrap_or_default()
                            .to_string_lossy()
                            .to_string();
                        let _ = handle.emit("open-file", path);
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![greet, scan_folder, get_cli_args])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}