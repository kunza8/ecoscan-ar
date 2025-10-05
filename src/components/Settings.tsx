import React, { useState, useEffect } from 'react';

interface SettingsProps {
  onClose: () => void;
}

interface AppSettings {
  enableSound: boolean;
  enableVibration: boolean;
  autoCapture: boolean;
  autoCaptureDelay: number;
  cameraResolution: 'low' | 'medium' | 'high';
  enableNotifications: boolean;
  darkMode: boolean;
  language: string;
}

const defaultSettings: AppSettings = {
  enableSound: true,
  enableVibration: true,
  autoCapture: false,
  autoCaptureDelay: 3000,
  cameraResolution: 'high',
  enableNotifications: true,
  darkMode: false,
  language: 'en'
};

export const Settings: React.FC<SettingsProps> = ({ onClose }) => {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [activeTab, setActiveTab] = useState<'general' | 'camera' | 'privacy' | 'about'>('general');

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('ecoscan-settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...defaultSettings, ...parsed });
      } catch (error) {
        console.error('Failed to parse saved settings:', error);
      }
    }
  }, []);

  // Save settings to localStorage whenever they change
  const updateSetting = (key: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem('ecoscan-settings', JSON.stringify(newSettings));
  };

  const clearAllData = () => {
    if (window.confirm('Are you sure you want to clear all app data? This cannot be undone.')) {
      localStorage.clear();
      if ('caches' in window) {
        caches.keys().then(names => {
          names.forEach(name => caches.delete(name));
        });
      }
      window.alert('All data cleared successfully!');
    }
  };

  return (
    <div className="w-full h-full bg-gradient-to-br from-purple-50 via-pink-50 to-violet-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-purple-200/50 px-4 py-4 flex-shrink-0 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg rotate-3 hover:rotate-0 transition-transform duration-300">
              <span className="text-white text-xl">⚙️</span>
            </div>
            <div>
              <h2 className="text-xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Settings</h2>
              <p className="text-sm text-purple-600 font-semibold">Customize your experience</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 flex items-center justify-center text-gray-600 hover:text-gray-800 shadow-md transition-all duration-200 hover:scale-105"
            aria-label="Close settings"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex bg-white border-b border-gray-200 px-4 flex-shrink-0 overflow-x-auto">
        {[
          { key: 'general', label: 'General', icon: '🔧' },
          { key: 'camera', label: 'Camera', icon: '📷' },
          { key: 'privacy', label: 'Privacy', icon: '🔒' },
          { key: 'about', label: 'About', icon: 'ℹ️' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 min-w-max py-3 px-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? 'text-purple-600 border-b-2 border-purple-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <span className="text-base">{tab.icon}</span>
              <span>{tab.label}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'general' && (
          <div className="space-y-4">
            <SettingSection title="User Experience" icon="✨">
              <ToggleSetting
                label="Sound Effects"
                description="Play sounds for scan results and notifications"
                value={settings.enableSound}
                onChange={(value) => updateSetting('enableSound', value)}
              />
              <ToggleSetting
                label="Vibration Feedback"
                description="Vibrate device for confirmations and alerts"
                value={settings.enableVibration}
                onChange={(value) => updateSetting('enableVibration', value)}
              />
              <ToggleSetting
                label="Push Notifications"
                description="Receive notifications about app updates"
                value={settings.enableNotifications}
                onChange={(value) => updateSetting('enableNotifications', value)}
              />
            </SettingSection>

            <SettingSection title="Appearance" icon="🎨">
              <ToggleSetting
                label="Dark Mode"
                description="Switch to dark theme (coming soon)"
                value={settings.darkMode}
                onChange={(value) => updateSetting('darkMode', value)}
                disabled={true}
              />
              <SelectSetting
                label="Language"
                description="Choose your preferred language"
                value={settings.language}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'es', label: 'Español (Coming Soon)', disabled: true },
                  { value: 'fr', label: 'Français (Coming Soon)', disabled: true }
                ]}
                onChange={(value) => updateSetting('language', value)}
              />
            </SettingSection>
          </div>
        )}

        {activeTab === 'camera' && (
          <div className="space-y-4">
            <SettingSection title="Camera Settings" icon="📸">
              <ToggleSetting
                label="Auto Capture"
                description="Automatically take photos after countdown"
                value={settings.autoCapture}
                onChange={(value) => updateSetting('autoCapture', value)}
              />
              {settings.autoCapture && (
                <SliderSetting
                  label="Auto Capture Delay"
                  description="Time before automatic capture (seconds)"
                  value={settings.autoCaptureDelay / 1000}
                  min={1}
                  max={10}
                  step={1}
                  onChange={(value) => updateSetting('autoCaptureDelay', value * 1000)}
                />
              )}
              <SelectSetting
                label="Camera Resolution"
                description="Higher resolution provides better accuracy"
                value={settings.cameraResolution}
                options={[
                  { value: 'low', label: 'Low (640x480)' },
                  { value: 'medium', label: 'Medium (1280x720)' },
                  { value: 'high', label: 'High (1920x1440)' }
                ]}
                onChange={(value) => updateSetting('cameraResolution', value)}
              />
            </SettingSection>

            <SettingSection title="AI Processing" icon="🤖">
              <InfoCard
                title="Detection Models"
                description="EcoScan uses multiple AI models for accurate waste classification"
                items={[
                  'Google Vision API for object detection',
                  'TensorFlow.js for offline processing',
                  'Custom waste classification algorithms'
                ]}
              />
            </SettingSection>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-4">
            <SettingSection title="Data & Privacy" icon="🛡️">
              <InfoCard
                title="Your Privacy Matters"
                description="EcoScan is designed with privacy in mind"
                items={[
                  'Images are processed locally when possible',
                  'No personal data is stored on our servers',
                  'Camera access is only used for scanning',
                  'All scan results stay on your device'
                ]}
              />
              <ActionSetting
                label="Clear All Data"
                description="Remove all app data and cached files"
                buttonText="Clear Data"
                buttonClass="bg-red-500 hover:bg-red-600 text-white"
                onAction={clearAllData}
              />
            </SettingSection>

            <SettingSection title="Permissions" icon="🔐">
              <InfoCard
                title="Required Permissions"
                description="EcoScan needs these permissions to function"
                items={[
                  'Camera: Required for scanning waste items',
                  'Storage: Save scan results and settings',
                  'Network: Access AI processing services'
                ]}
              />
            </SettingSection>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="space-y-4">
            <SettingSection title="App Information" icon="📱">
              <InfoCard
                title="EcoScan AR v1.0.0"
                description="Smart waste classification powered by AI"
                items={[
                  'Built with React & TypeScript',
                  'Powered by TensorFlow.js',
                  'Deployed on Cloudflare Pages',
                  'Made with 💚 for the environment'
                ]}
              />
            </SettingSection>

            <SettingSection title="Mission" icon="🌍">
              <InfoCard
                title="Environmental Impact"
                description="Our mission is to reduce environmental harm through better waste disposal"
                items={[
                  'Identify toxic waste that harms the environment',
                  'Prevent hazardous materials from entering landfills',
                  'Promote proper recycling and disposal',
                  'Protect communities from dangerous waste'
                ]}
              />
            </SettingSection>

            <SettingSection title="Creator" icon="👨‍💻">
              <InfoCard
                title="Made by Phurba"
                description="Created with love for HackHarvard"
                items={[
                  'Developed for environmental sustainability',
                  'Open source and community-driven',
                  'Built to save lives and protect nature'
                ]}
              />
            </SettingSection>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper Components
const SettingSection: React.FC<{ title: string; icon: string; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
    <div className="bg-gradient-to-r from-purple-500 to-violet-500 text-white p-4">
      <h3 className="font-bold text-lg flex items-center gap-2">
        <span className="text-xl">{icon}</span>
        {title}
      </h3>
    </div>
    <div className="p-4 space-y-4">
      {children}
    </div>
  </div>
);

const ToggleSetting: React.FC<{
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}> = ({ label, description, value, onChange, disabled = false }) => (
  <div className="flex items-center justify-between">
    <div className="flex-1">
      <div className="font-medium text-gray-900">{label}</div>
      <div className="text-sm text-gray-600">{description}</div>
    </div>
    <button
      onClick={() => !disabled && onChange(!value)}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        value ? 'bg-purple-500' : 'bg-gray-300'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          value ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

const SelectSetting: React.FC<{
  label: string;
  description: string;
  value: string;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  onChange: (value: string) => void;
}> = ({ label, description, value, options, onChange }) => (
  <div>
    <div className="mb-2">
      <div className="font-medium text-gray-900">{label}</div>
      <div className="text-sm text-gray-600">{description}</div>
    </div>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
    >
      {options.map(option => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

const SliderSetting: React.FC<{
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}> = ({ label, description, value, min, max, step, onChange }) => (
  <div>
    <div className="mb-2">
      <div className="font-medium text-gray-900">{label}</div>
      <div className="text-sm text-gray-600">{description}</div>
    </div>
    <div className="flex items-center gap-4">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
      />
      <span className="text-sm font-medium text-gray-700 min-w-[3rem]">{value}s</span>
    </div>
  </div>
);

const ActionSetting: React.FC<{
  label: string;
  description: string;
  buttonText: string;
  buttonClass: string;
  onAction: () => void;
}> = ({ label, description, buttonText, buttonClass, onAction }) => (
  <div className="flex items-center justify-between">
    <div className="flex-1">
      <div className="font-medium text-gray-900">{label}</div>
      <div className="text-sm text-gray-600">{description}</div>
    </div>
    <button
      onClick={onAction}
      className={`px-4 py-2 rounded-lg font-medium transition-colors ${buttonClass}`}
    >
      {buttonText}
    </button>
  </div>
);

const InfoCard: React.FC<{
  title: string;
  description: string;
  items: string[];
}> = ({ title, description, items }) => (
  <div className="bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-200 rounded-xl p-4">
    <h4 className="font-bold text-purple-800 mb-2">{title}</h4>
    <p className="text-sm text-purple-700 mb-3">{description}</p>
    <ul className="space-y-1">
      {items.map((item, index) => (
        <li key={index} className="text-sm text-purple-600 flex items-start">
          <span className="text-purple-500 mr-2">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);