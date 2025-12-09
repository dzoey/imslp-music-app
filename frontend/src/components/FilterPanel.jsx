import React, { useState, useEffect } from 'react';
import { Filter, Search, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { getCategories } from '../services/api';

function FilterPanel({ 
  filters, 
  onFilterChange, 
  searchType, 
  onSearchTypeChange, 
  onSearch, 
  loading,
  isRadio = false 
}) {
  const [categories, setCategories] = useState({
    timePeriods: [],
    instruments: [],
    genres: []
  });
  const [expandedSections, setExpandedSections] = useState({
    type: true,
    period: true,
    instrument: true,
    genre: true,
    composer: true
  });
  const [composerSearch, setComposerSearch] = useState('');

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters };
    if (value === '' || value === null) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    onFilterChange(newFilters);
  };

  const clearFilters = () => {
    onFilterChange({});
    setComposerSearch('');
  };

  const filterCount = Object.keys(filters).length;

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="p-4 bg-gray-50 border-b flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-gray-600" />
          <h2 className="font-semibold text-gray-800">Filters</h2>
          {filterCount > 0 && (
            <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">
              {filterCount}
            </span>
          )}
        </div>
        {filterCount > 0 && (
          <button
            onClick={clearFilters}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="p-4 space-y-4 max-h-96 lg:max-h-none overflow-y-auto scrollbar-thin">
        {/* Search Type (only for library) */}
        {!isRadio && (
          <div className="border-b pb-4">
            <button
              onClick={() => toggleSection('type')}
              className="flex items-center justify-between w-full text-left font-medium text-gray-700"
            >
              <span>Content Type</span>
              {expandedSections.type ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {expandedSections.type && (
              <div className="mt-3 space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="searchType"
                    value="scores"
                    checked={searchType === 'scores'}
                    onChange={(e) => onSearchTypeChange(e.target.value)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">Scores (PDF)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="searchType"
                    value="recordings"
                    checked={searchType === 'recordings'}
                    onChange={(e) => onSearchTypeChange(e.target.value)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">Recordings</span>
                </label>
              </div>
            )}
          </div>
        )}

        {/* Time Period */}
        <div className="border-b pb-4">
          <button
            onClick={() => toggleSection('period')}
            className="flex items-center justify-between w-full text-left font-medium text-gray-700"
          >
            <span>Time Period</span>
            {expandedSections.period ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {expandedSections.period && (
            <div className="mt-3">
              <select
                value={filters.period || ''}
                onChange={(e) => handleFilterChange('period', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Any period</option>
                {categories.timePeriods.map(period => (
                  <option key={period.id} value={period.id}>
                    {period.name} ({period.years})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Instrument */}
        <div className="border-b pb-4">
          <button
            onClick={() => toggleSection('instrument')}
            className="flex items-center justify-between w-full text-left font-medium text-gray-700"
          >
            <span>Instrument</span>
            {expandedSections.instrument ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {expandedSections.instrument && (
            <div className="mt-3">
              <select
                value={filters.instrument || ''}
                onChange={(e) => handleFilterChange('instrument', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Any instrument</option>
                {categories.instruments.map(instrument => (
                  <option key={instrument.id} value={instrument.id}>
                    {instrument.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Genre */}
        <div className="border-b pb-4">
          <button
            onClick={() => toggleSection('genre')}
            className="flex items-center justify-between w-full text-left font-medium text-gray-700"
          >
            <span>Genre</span>
            {expandedSections.genre ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {expandedSections.genre && (
            <div className="mt-3">
              <select
                value={filters.genre || ''}
                onChange={(e) => handleFilterChange('genre', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Any genre</option>
                {categories.genres.map(genre => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="pb-4">
          <button
            onClick={() => toggleSection('composer')}
            className="flex items-center justify-between w-full text-left font-medium text-gray-700"
          >
            <span>Composer</span>
            {expandedSections.composer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {expandedSections.composer && (
            <div className="mt-3">
              <input
                type="text"
                value={filters.composer || ''}
                onChange={(e) => handleFilterChange('composer', e.target.value)}
                placeholder="e.g., Bach, Mozart, Chopin"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Search Button */}
      <div className="p-4 bg-gray-50 border-t">
        <button
          onClick={onSearch}
          disabled={loading || filterCount === 0}
          className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-lg font-medium transition ${
            filterCount === 0
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {loading ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Searching...</span>
            </>
          ) : (
            <>
              <Search className="w-5 h-5" />
              <span>{isRadio ? 'Load Radio' : 'Search'}</span>
            </>
          )}
        </button>
        {filterCount === 0 && (
          <p className="text-xs text-gray-500 mt-2 text-center">
            Select at least one filter to search
          </p>
        )}
      </div>
    </div>
  );
}

export default FilterPanel;