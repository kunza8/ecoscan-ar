import React, { useState } from 'react';
import { ClassificationResult, WasteCategory } from '../types';
import { wasteClassifier } from '../services/classification';

interface ResultsProps {
  result: ClassificationResult;
  capturedImage?: string;
  onNewScan: () => void;
  onViewInstructions: () => void;
  onShare?: () => void;
}

export const Results: React.FC<ResultsProps> = ({
  result,
  capturedImage,
  onNewScan,
  onViewInstructions,
  onShare
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'detections' | 'analysis'>('analysis');

  const categoryInfo = getCategoryInfo(result.category);
  const stats = wasteClassifier.getClassificationStats(result);

  return (
    <div className="w-full h-full bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col overflow-hidden">
      {/* Modern Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-blue-200/50 px-4 py-4 flex-shrink-0 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg rotate-3 hover:rotate-0 transition-transform duration-300">
              <span className="text-white text-xl">📊</span>
            </div>
            <div>
              <h2 className="text-xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Analysis Complete</h2>
              <p className="text-sm text-blue-600 font-semibold">AI Classification Results</p>
            </div>
          </div>
          <button
            onClick={onNewScan}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 flex items-center justify-center text-gray-600 hover:text-gray-800 shadow-md transition-all duration-200 hover:scale-105"
            aria-label="New scan"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Enhanced Main result card */}
        <div className="p-6">
          <div className="relative">
            {/* Glow effect */}
            <div className={`absolute inset-0 ${categoryInfo.bgColor} rounded-3xl blur-lg opacity-20`}></div>

            <div className={`relative ${categoryInfo.bgColor} text-white rounded-3xl p-8 shadow-2xl border border-white/20`}>
              <div className="text-center">
                <div className="relative mb-6">
                  <div className="text-8xl mb-4 animate-bounce">{categoryInfo.icon}</div>
                  <div className="absolute inset-0 text-8xl opacity-30 blur-sm">{categoryInfo.icon}</div>
                </div>
                <h3 className="text-3xl font-black mb-4 drop-shadow-lg">{categoryInfo.title}</h3>
                <div className="relative">
                  <div className="text-2xl font-bold bg-white/25 backdrop-blur-sm rounded-full px-6 py-3 inline-block shadow-lg border border-white/30">
                    {(result.confidence * 100).toFixed(0)}% Confidence
                  </div>
                  <div className="absolute inset-0 bg-white/10 rounded-full blur-md"></div>
                </div>
              </div>

              {/* Enhanced Quick stats */}
              <div className="grid grid-cols-3 gap-4 mt-8">
                <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-4 text-center shadow-lg border border-white/20 hover:bg-white/30 transition-all duration-300 transform hover:scale-105">
                  <div className="text-3xl font-black mb-2">{stats.totalDetections}</div>
                  <div className="text-sm opacity-90 font-bold">Detections</div>
                </div>
                <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-4 text-center shadow-lg border border-white/20 hover:bg-white/30 transition-all duration-300 transform hover:scale-105">
                  <div className="text-3xl font-black mb-2">{stats.confidenceDistribution.high}</div>
                  <div className="text-sm opacity-90 font-bold">High Conf.</div>
                </div>
                <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-4 text-center shadow-lg border border-white/20 hover:bg-white/30 transition-all duration-300 transform hover:scale-105">
                  <div className="text-3xl font-black mb-2">{Object.keys(stats.sourceBreakdown).length}</div>
                  <div className="text-sm opacity-90 font-bold">AI Sources</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Simplified Tab Navigation */}
        <div className="flex bg-white border-b border-gray-200 px-4 flex-shrink-0">
          {[
            { key: 'summary', label: 'Summary', icon: '📊' },
            { key: 'detections', label: 'Detections', icon: '🔍' },
            { key: 'analysis', label: 'Analysis', icon: '🧠' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex-1 py-3 px-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'text-blue-600 border-b-2 border-blue-600'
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
        <div className="p-4 flex-1 overflow-y-auto">
          {activeTab === 'summary' && (
            <div className="space-y-4">
              {capturedImage && (
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <span>📸</span>
                    Ultra-Wide Scanned Image
                  </h4>
                  <div className="w-full aspect-[21/6] bg-gray-100 rounded-lg overflow-hidden shadow-lg">
                    <img
                      src={capturedImage}
                      alt="Ultra-wide scanned item"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 text-center">Ultra-wide capture (21:6 taller display for better viewing)</p>
                </div>
              )}

              <div className="bg-white rounded-lg p-4 shadow-sm">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span>🤔</span>
                  Analysis
                </h4>
                <p className="text-gray-700 text-sm">{result.reasoning}</p>
              </div>

              {result.category === 'toxic' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h4 className="font-semibold text-red-800 mb-2 flex items-center gap-2">
                    <span>⚠️</span>
                    Safety Warning
                  </h4>
                  <p className="text-red-700 text-sm">
                    This item contains hazardous materials. Handle with care and dispose according to local regulations.
                  </p>
                </div>
              )}

              {result.category === 'eco' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                    <span>♻️</span>
                    Recycling Info
                  </h4>
                  <p className="text-green-700 text-sm">
                    This item can be recycled! Check your local recycling guidelines for proper disposal.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'detections' && (
            <div className="space-y-3">
              {result.detections.map((detection, index) => (
                <div key={index} className="bg-white rounded-lg p-3 shadow-sm">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-gray-900 text-sm">{detection.label}</div>
                      <div className="text-xs text-gray-500">{detection.source}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-gray-700">
                        {(detection.confidence * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'analysis' && (
            <div className="space-y-4">
              {/* Ultra-Wide Scanned Image */}
              {capturedImage && (
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <span>📸</span>
                    Ultra-Wide Scanned Image
                  </h4>
                  <div className="w-full aspect-[21/6] bg-gray-100 rounded-lg overflow-hidden shadow-xl border border-gray-200">
                    <img
                      src={capturedImage}
                      alt="Ultra-wide scanned waste item"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 text-center">Ultra-wide capture (21:6 taller display) shows more context and objects</p>
                </div>
              )}

              {/* Main Analysis Results */}
              <div className="bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-200 rounded-xl p-4 shadow-md">
                <h4 className="font-bold text-purple-800 mb-3 flex items-center gap-2 text-lg">
                  <span>🧠</span>
                  AI Analysis Results
                </h4>
                <div className="space-y-3">
                  <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-purple-700">Classification</span>
                      <span className="font-bold text-purple-800 capitalize">{result.category}</span>
                    </div>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-purple-700">Confidence Level</span>
                      <span className="font-bold text-purple-800">{(result.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-purple-700">Objects Detected</span>
                      <span className="font-bold text-purple-800">{result.detections.length}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Confidence Distribution */}
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span>📊</span>
                  Confidence Distribution
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">High Confidence (&gt;70%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${(stats.confidenceDistribution.high / stats.totalDetections) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-bold w-8">{stats.confidenceDistribution.high}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Medium Confidence (40-70%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-yellow-500"
                          style={{ width: `${(stats.confidenceDistribution.medium / stats.totalDetections) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-bold w-8">{stats.confidenceDistribution.medium}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Low Confidence (&lt;40%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-red-500"
                          style={{ width: `${(stats.confidenceDistribution.low / stats.totalDetections) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-bold w-8">{stats.confidenceDistribution.low}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Sources */}
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span>🤖</span>
                  AI Processing Sources
                </h4>
                <div className="space-y-2">
                  {Object.entries(stats.sourceBreakdown).map(([source, count]) => (
                    <div key={source} className="flex justify-between items-center bg-gray-50 rounded-lg p-2">
                      <span className="text-sm font-medium">{source}</span>
                      <span className="text-sm bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-bold">
                        {`${count} detection${count !== 1 ? 's' : ''}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Processing Details */}
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span>⚡</span>
                  Processing Details
                </h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Processing Time</span>
                    <span className="font-medium">Extended timeout (60s)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Image Resolution</span>
                    <span className="font-medium">Ultra-wide (21:9)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>AI Models Used</span>
                    <span className="font-medium">{Object.keys(stats.sourceBreakdown).length}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Simplified Action buttons */}
      <div className="p-4 space-y-3 bg-white border-t border-gray-200 flex-shrink-0">
        <button
          onClick={onViewInstructions}
          className={`w-full ${categoryInfo.buttonClass} text-white font-semibold py-3 px-6 rounded-xl flex items-center justify-center gap-2`}
        >
          <span className="text-base">📋</span>
          <span>View Disposal Guide</span>
        </button>

        <div className="flex gap-3">
          <button
            onClick={onNewScan}
            className="flex-1 bg-blue-500 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2"
          >
            <span>🔄</span>
            <span>Scan Again</span>
          </button>

          {onShare && (
            <button
              onClick={onShare}
              className="bg-gray-500 text-white font-semibold py-3 px-4 rounded-xl"
              aria-label="Share results"
            >
              📤
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

function getCategoryInfo(category: WasteCategory) {
  switch (category) {
    case 'toxic':
      return {
        title: 'TOXIC WASTE',
        icon: '☢️',
        bgColor: 'bg-gradient-to-br from-red-500 via-red-600 to-red-700',
        buttonClass: 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700'
      };
    case 'eco':
      return {
        title: 'RECYCLABLE',
        icon: '♻️',
        bgColor: 'bg-gradient-to-br from-emerald-500 via-green-600 to-emerald-700',
        buttonClass: 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700'
      };
    default:
      return {
        title: 'UNKNOWN',
        icon: '❓',
        bgColor: 'bg-gradient-to-br from-amber-500 via-yellow-600 to-amber-700',
        buttonClass: 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700'
      };
  }
}