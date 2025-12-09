import React, { useState, useEffect, useCallback } from 'react';
import { Music, Radio, Settings, Library } from 'lucide-react';
import FilterPanel from './components/FilterPanel';
import ResultsList from './components/ResultsList';
import RadioPlayer from './components/RadioPlayer';
import CredentialsModal from './components/CredentialsModal';
import { searchWorks, getRecordings, checkCredentials } from './services/api';
import useLocalStorage from './hooks/useLocalStorage';

function App() {
  const [activeTab, setActiveTab] = useState('library');
  const [filters, setFilters] = useState({});
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCredentials, setShowCredentials] = useState(false);
  const [hasCredentials, setHasCredentials] = useState(false);
  const [searchType, setSearchType] = useState('scores');
  
  // Radio state
  const [radioFilters, setRadioFilters] = useLocalStorage('radioFilters', {});
  const [radioTracks, setRadioTracks] = useState([]);
  const [radioFiltersChanged, setRadioFiltersChanged] = useState(false);

  useEffect(() => {
    checkCredentials().then(data => {
      setHasCredentials(data.hasCredentials);
    });
  }, []);

  const handleSearch = useCallback(async () => {
    if (Object.keys(filters).length === 0) {
      setError('Please select at least one filter');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await searchWorks(filters, searchType);
      setResults(data);
      if (data.length === 0) {
        setError('No results found. Try adjusting your filters.');
      }
    } catch (err) {
      setError(err.message || 'Failed to search. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filters, searchType]);

  const handleRadioSearch = useCallback(async (forceRefresh = false) => {
    if (Object.keys(radioFilters).length === 0) {
      setError('Please select at least one filter for radio');
      return;
    }

    // If filters haven't changed and we have tracks, don't refetch
    if (!forceRefresh && !radioFiltersChanged && radioTracks.length > 0) {
      return radioTracks;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getRecordings(radioFilters);
      setRadioTracks(data);
      setRadioFiltersChanged(false);
      return data;
    } catch (err) {
      setError(err.message || 'Failed to load radio tracks.');
      return [];
    } finally {
      setLoading(false);
    }
  }, [radioFilters, radioFiltersChanged, radioTracks]);

  const handleRadioFilterChange = (newFilters) => {
    setRadioFilters(newFilters);
    setRadioFiltersChanged(true);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-800 to-indigo-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Music className="w-10 h-10" />
              <div>
                <h1 className="text-2xl font-bold">IMSLP Music Library</h1>
                <p className="text-blue-200 text-sm">Access scores and recordings from IMSLP</p>
              </div>
            </div>
            <button
              onClick={() => setShowCredentials(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-700 hover:bg-blue-600 rounded-lg transition"
            >
              <Settings className="w-5 h-5" />
              <span>{hasCredentials ? 'Update' : 'Set'} Credentials</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8 border-b border-blue-700">
            <button
              onClick={() => setActiveTab('library')}
              className={`flex items-center space-x-2 px-4 py-3 font-medium transition ${
                activeTab === 'library'
                  ? 'border-b-2 border-white text-white'
                  : 'text-blue-300 hover:text-white'
              }`}
            >
              <Library className="w-5 h-5" />
              <span>Library</span>
            </button>
            <button
              onClick={() => setActiveTab('radio')}
              className={`flex items-center space-x-2 px-4 py-3 font-medium transition ${
                activeTab === 'radio'
                  ? 'border-b-2 border-white text-white'
                  : 'text-blue-300 hover:text-white'
              }`}
            >
              <Radio className="w-5 h-5" />
              <span>Radio</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {activeTab === 'library' ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Filter Panel */}
            <div className="lg:col-span-1">
              <FilterPanel
                filters={filters}
                onFilterChange={setFilters}
                searchType={searchType}
                onSearchTypeChange={setSearchType}
                onSearch={handleSearch}
                loading={loading}
              />
            </div>

            {/* Results */}
            <div className="lg:col-span-3">
              <ResultsList
                results={results}
                loading={loading}
                searchType={searchType}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Radio Filter Panel */}
            <div className="lg:col-span-1">
              <FilterPanel
                filters={radioFilters}
                onFilterChange={handleRadioFilterChange}
                searchType="recordings"
                onSearchTypeChange={() => {}}
                onSearch={() => handleRadioSearch(true)}
                loading={loading}
                isRadio
              />
            </div>

            {/* Radio Player */}
            <div className="lg:col-span-3">
              <RadioPlayer
                tracks={radioTracks}
                onLoadTracks={handleRadioSearch}
                loading={loading}
                filtersChanged={radioFiltersChanged}
              />
            </div>
          </div>
        )}
      </main>

      {/* Credentials Modal */}
      {showCredentials && (
        <CredentialsModal
          onClose={() => setShowCredentials(false)}
          onSave={() => {
            setHasCredentials(true);
            setShowCredentials(false);
          }}
        />
      )}
    </div>
  );
}

export default App;