import React, { useState, useEffect } from 'react';
import { X, Key, User, Lock, Trash2 } from 'lucide-react';
import { saveCredentials, clearCredentials, checkCredentials } from '../services/api';

function CredentialsModal({ onClose, onSave }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [hasExisting, setHasExisting] = useState(false);
  const [existingUsername, setExistingUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    checkCredentials().then(data => {
      setHasExisting(data.hasCredentials);
      setExistingUsername(data.username || '');
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    
    if (!username || !password) {
      setError('Please enter both username and password');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await saveCredentials(username, password);
      onSave();
    } catch (err) {
      setError('Failed to save credentials');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    try {
      await clearCredentials();
      setHasExisting(false);
      setExistingUsername('');
      setUsername('');
      setPassword('');
    } catch (err) {
      setError('Failed to clear credentials');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <Key className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl font-semibold">IMSLP Credentials</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {hasExisting && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                Credentials stored for: <strong>{existingUsername}</strong>
              </p>
              <button
                onClick={handleClear}
                className="mt-2 flex items-center space-x-1 text-sm text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear credentials</span>
              </button>
            </div>
          )}

          <p className="text-gray-600 mb-6">
            Enter your IMSLP account credentials to access premium features. 
            Your credentials are stored securely in your session.
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Your IMSLP username"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Your IMSLP password"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Credentials'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CredentialsModal;