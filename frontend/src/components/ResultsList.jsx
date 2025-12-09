import React, { useState } from 'react';
import { FileText, Music, Download, Play, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { getWorkDetails, getProxyUrl } from '../services/api';
import AudioPlayer from './AudioPlayer';

function ResultsList({ results, loading, searchType }) {
  const [expandedWork, setExpandedWork] = useState(null);
  const [workDetails, setWorkDetails] = useState({});
  const [loadingDetails, setLoadingDetails] = useState(null);
  const [playingFile, setPlayingFile] = useState(null);

  const handleExpand = async (work) => {
    if (expandedWork === work.pageTitle) {
      setExpandedWork(null);
      return;
    }

    setExpandedWork(work.pageTitle);

    if (!workDetails[work.pageTitle]) {
      setLoadingDetails(work.pageTitle);
      try {
        const details = await getWorkDetails(work.pageTitle);
        setWorkDetails(prev => ({
          ...prev,
          [work.pageTitle]: details
        }));
      } catch (error) {
        console.error('Failed to load work details:', error);
      } finally {
        setLoadingDetails(null);
      }
    }
  };

  const handleDownload = (file) => {
    const url = getProxyUrl(file.url);
    window.open(url, '_blank');
  };

  const handlePlay = (file) => {
    setPlayingFile(file);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12">
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <p className="text-gray-500">Searching IMSLP...</p>
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12">
        <div className="text-center">
          <Music className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600">No results yet</h3>
          <p className="text-gray-400 mt-2">
            Use the filters on the left to search for {searchType}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Playing audio */}
      {playingFile && (
        <div className="bg-white rounded-xl shadow-md p-4">
          <AudioPlayer
            file={playingFile}
            onClose={() => setPlayingFile(null)}
          />
        </div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-gray-600">
          Found <span className="font-semibold">{results.length}</span> {searchType}
        </p>
      </div>

      {/* Results list */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <ul className="divide-y divide-gray-100">
          {results.map((work, index) => (
            <li key={work.pageId || index} className="hover:bg-gray-50">
              <button
                onClick={() => handleExpand(work)}
                className="w-full px-6 py-4 text-left"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{work.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {work.composer}
                      {work.compositionDate && ` • ${work.compositionDate}`}
                    </p>
                    <div className="flex items-center space-x-3 mt-2">
                      {work.hasScores && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          <FileText className="w-3 h-3 mr-1" />
                          Scores
                        </span>
                      )}
                      {work.hasRecordings && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          <Music className="w-3 h-3 mr-1" />
                          Recordings
                        </span>
                      )}
                      {work.hasMidi && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                          MIDI
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="ml-4">
                    {expandedWork === work.pageTitle ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>
              </button>

              {/* Expanded details */}
              {expandedWork === work.pageTitle && (
                <div className="px-6 pb-4 border-t border-gray-100 bg-gray-50">
                  {loadingDetails === work.pageTitle ? (
                    <div className="py-8 text-center">
                      <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
                      <p className="text-sm text-gray-500 mt-2">Loading files...</p>
                    </div>
                  ) : workDetails[work.pageTitle]?.files?.length > 0 ? (
                    <div className="py-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">Available Files</h4>
                      <div className="space-y-2">
                        {workDetails[work.pageTitle].files.map((file, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200"
                          >
                            <div className="flex items-center space-x-3">
                              {file.type === 'score' && <FileText className="w-5 h-5 text-blue-500" />}
                              {file.type === 'recording' && <Music className="w-5 h-5 text-green-500" />}
                              {file.type === 'midi' && <Music className="w-5 h-5 text-purple-500" />}
                              <div>
                                <p className="text-sm font-medium text-gray-800 truncate max-w-xs">
                                  {file.name}
                                </p>
                                {file.size && (
                                  <p className="text-xs text-gray-500">
                                    {(file.size / 1024 / 1024).toFixed(2)} MB
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {(file.type === 'recording' || file.type === 'midi') && (
                                <button
                                  onClick={() => handlePlay(file)}
                                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                                  title="Play"
                                >
                                  <Play className="w-5 h-5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDownload(file)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                title="Download"
                              >
                                <Download className="w-5 h-5" />
                              </button>
                              {file.url && (
                                <a
                                  href={file.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                                  title="Open in IMSLP"
                                >
                                  <ExternalLink className="w-5 h-5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-gray-500">
                      No files found for this work
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default ResultsList;