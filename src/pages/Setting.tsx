import React, { useEffect, useState } from 'react';
import { getSettings, updateSetting } from '../db/database';
import { buttonVariants } from '@/components/ui/button';
import { Link } from 'react-router-dom';

// Adjust path to your database file

const Setting = () => {
  const [directory, setDirectory] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [loading, setLoading] = useState(true);

  // 1. Load saved settings from SQLite on component mount
  useEffect(() => {
    async function loadStoredSettings() {
      try {
        const settings = await getSettings();
        if (settings.search_directory) setDirectory(settings.search_directory);
        if (settings.set_default) setIsDefault(settings.set_default === 'true');
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    }
    loadStoredSettings();
  }, []);

  // 2. Handle changes and save to SQLite dynamically
  const handleDirectoryChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDirectory(val);
    await updateSetting('search_directory', val);
  };

  const handleCheckboxChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setIsDefault(checked);
    await updateSetting('set_default', checked.toString()); // SQLite text storage
  };

  if (loading) return <div className="p-4">Loading settings...</div>;

  return (
    <div className="p-6 space-y-4">

      <Link to="/" className={buttonVariants({ variant: "secondary" })}>Back</Link>

      <div className="flex items-center gap-4">
        <label className="font-semibold">Directory to search:</label>
        <input
          type="text"
          value={directory}
          onChange={handleDirectoryChange}
          placeholder='e.g., D:\projects\pdf\samples'
          className="bg-gray-800 text-white p-2 rounded border border-gray-700 min-w-[300px]"
        />
      </div>

      <div className="flex items-center gap-4">
        <label className="font-semibold">Set as default:</label>
        <input
          type="checkbox"
          checked={isDefault}
          onChange={handleCheckboxChange}
          className="w-4 h-4 accent-blue-500 cursor-pointer"
        />
      </div>
    </div>
  );
};

export default Setting;