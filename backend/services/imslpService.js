import axios from 'axios';
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 600 }); // 10 minute cache
const IMSLP_API = process.env.IMSLP_API_BASE || 'https://imslp.org/api.php';

// Time periods available on IMSLP
const TIME_PERIODS = [
  { id: 'medieval', name: 'Medieval', years: '500-1400' },
  { id: 'renaissance', name: 'Renaissance', years: '1400-1600' },
  { id: 'baroque', name: 'Baroque', years: '1600-1750' },
  { id: 'classical', name: 'Classical', years: '1750-1820' },
  { id: 'earlyromantic', name: 'Early Romantic', years: '1820-1850' },
  { id: 'romantic', name: 'Romantic', years: '1850-1900' },
  { id: 'late-romantic', name: 'Late Romantic', years: '1850-1910' },
  { id: 'modern', name: '20th Century', years: '1900-1999' },
  { id: 'contemporary', name: '21st Century', years: '2000-present' }
];

// Instruments
const INSTRUMENTS = [
  { id: 'piano', name: 'Piano' },
  { id: 'violin', name: 'Violin' },
  { id: 'cello', name: 'Cello' },
  { id: 'viola', name: 'Viola' },
  { id: 'flute', name: 'Flute' },
  { id: 'clarinet', name: 'Clarinet' },
  { id: 'oboe', name: 'Oboe' },
  { id: 'bassoon', name: 'Bassoon' },
  { id: 'trumpet', name: 'Trumpet' },
  { id: 'horn', name: 'Horn' },
  { id: 'trombone', name: 'Trombone' },
  { id: 'organ', name: 'Organ' },
  { id: 'harpsichord', name: 'Harpsichord' },
  { id: 'guitar', name: 'Guitar' },
  { id: 'harp', name: 'Harp' },
  { id: 'voice', name: 'Voice' },
  { id: 'choir', name: 'Choir' },
  { id: 'orchestra', name: 'Orchestra' },
  { id: 'chamber', name: 'Chamber Music' },
  { id: 'string-quartet', name: 'String Quartet' }
];

// Genres
const GENRES = [
  { id: 'sonatas', name: 'Sonatas' },
  { id: 'symphonies', name: 'Symphonies' },
  { id: 'concertos', name: 'Concertos' },
  { id: 'operas', name: 'Operas' },
  { id: 'songs', name: 'Songs' },
  { id: 'etudes', name: 'Études' },
  { id: 'preludes', name: 'Preludes' },
  { id: 'fugues', name: 'Fugues' },
  { id: 'variations', name: 'Variations' },
  { id: 'masses', name: 'Masses' },
  { id: 'cantatas', name: 'Cantatas' },
  { id: 'chamber-music', name: 'Chamber Music' }
];

export async function getCategories() {
  return {
    timePeriods: TIME_PERIODS,
    instruments: INSTRUMENTS,
    genres: GENRES
  };
}

export async function getComposers(letter = null, instrument = null, period = null) {
  const cacheKey = `composers-${letter}-${instrument}-${period}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  try {
    // Use IMSLP's category API to get composers
    let category = 'Category:Composers';
    
    if (period) {
      category = `Category:${period.charAt(0).toUpperCase() + period.slice(1)} era composers`;
    }

    const response = await axios.get(IMSLP_API, {
      params: {
        action: 'query',
        list: 'categorymembers',
        cmtitle: category,
        cmlimit: 500,
        format: 'json'
      },
      timeout: 30000
    });

    let composers = response.data?.query?.categorymembers || [];
    
    // Filter by letter if specified
    if (letter) {
      composers = composers.filter(c => 
        c.title.toLowerCase().startsWith(letter.toLowerCase())
      );
    }

    // Format the results
    const formattedComposers = composers.map(c => ({
      id: c.pageid,
      name: c.title.replace('Category:', ''),
      pageTitle: c.title
    }));

    cache.set(cacheKey, formattedComposers);
    return formattedComposers;
  } catch (error) {
    console.error('Error fetching composers:', error.message);
    return [];
  }
}

export async function searchWorks(filters, type = 'scores') {
  const cacheKey = `search-${JSON.stringify(filters)}-${type}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  try {
    let allResults = [];
    
    // Build search query based on filters
    const searchTerms = [];
    
    if (filters.composer) {
      searchTerms.push(filters.composer);
    }
    
    if (filters.genre) {
      searchTerms.push(filters.genre);
    }

    // Use IMSLP's imslp action for work queries
    const params = {
      action: 'query',
      list: 'search',
      srsearch: searchTerms.join(' ') || 'piano',
      srnamespace: 0,
      srlimit: 100,
      format: 'json'
    };

    const response = await axios.get(IMSLP_API, {
      params,
      timeout: 30000
    });

    const searchResults = response.data?.query?.search || [];

    // Get details for each work
    for (const result of searchResults.slice(0, 50)) {
      const workDetails = await getWorkBasicInfo(result.title);
      if (workDetails) {
        // Apply local filtering
        if (shouldIncludeWork(workDetails, filters, type)) {
          allResults.push(workDetails);
        }
      }
    }

    cache.set(cacheKey, allResults);
    return allResults;
  } catch (error) {
    console.error('Error searching works:', error.message);
    return [];
  }
}

async function getWorkBasicInfo(title) {
  try {
    const response = await axios.get(IMSLP_API, {
      params: {
        action: 'parse',
        page: title,
        prop: 'wikitext|categories',
        format: 'json'
      },
      timeout: 15000
    });

    const data = response.data?.parse;
    if (!data) return null;

    const wikitext = data.wikitext?.['*'] || '';
    const categories = data.categories?.map(c => c['*']) || [];

    // Parse work info from wikitext
    const workInfo = parseWorkInfo(wikitext, title, categories);
    workInfo.pageId = data.pageid;
    workInfo.pageTitle = title;

    return workInfo;
  } catch (error) {
    console.error(`Error getting work info for ${title}:`, error.message);
    return null;
  }
}

function parseWorkInfo(wikitext, title, categories) {
  const info = {
    title: title,
    composer: '',
    compositionDate: '',
    instruments: [],
    genre: '',
    period: '',
    hasScores: false,
    hasRecordings: false,
    hasMidi: false,
    files: []
  };

  // Extract composer
  const composerMatch = wikitext.match(/\|composer\s*=\s*([^\n|]+)/i);
  if (composerMatch) {
    info.composer = composerMatch[1].trim();
  }

  // Extract composition date
  const dateMatch = wikitext.match(/\|date\s*=\s*([^\n|]+)/i);
  if (dateMatch) {
    info.compositionDate = dateMatch[1].trim();
  }

  // Extract instrumentation
  const instrMatch = wikitext.match(/\|instrumentation\s*=\s*([^\n|]+)/i);
  if (instrMatch) {
    info.instruments = instrMatch[1].split(/[,;]/).map(i => i.trim());
  }

  // Determine period from categories or date
  for (const period of TIME_PERIODS) {
    if (categories.some(c => c.toLowerCase().includes(period.name.toLowerCase()))) {
      info.period = period.id;
      break;
    }
  }

  // Check for files
  info.hasScores = wikitext.includes('.pdf') || wikitext.includes('File:');
  info.hasRecordings = wikitext.includes('.mp3') || wikitext.includes('.ogg') || 
                       wikitext.includes('.flac') || wikitext.includes('Recording');
  info.hasMidi = wikitext.includes('.mid');

  // Extract file links
  const fileMatches = wikitext.matchAll(/\[\[File:([^\]|]+)/gi);
  for (const match of fileMatches) {
    info.files.push({
      name: match[1],
      type: getFileType(match[1])
    });
  }

  return info;
}

function getFileType(filename) {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (['pdf'].includes(ext)) return 'score';
  if (['mp3', 'ogg', 'flac', 'wav'].includes(ext)) return 'recording';
  if (['mid', 'midi'].includes(ext)) return 'midi';
  return 'other';
}

function shouldIncludeWork(work, filters, type) {
  // Filter by type
  if (type === 'scores' && !work.hasScores) return false;
  if (type === 'recordings' && !work.hasRecordings) return false;

  // Filter by time period
  if (filters.period && work.period !== filters.period) {
    // Also check composition date
    const year = parseInt(work.compositionDate);
    if (year) {
      const periodDef = TIME_PERIODS.find(p => p.id === filters.period);
      if (periodDef) {
        const [start, end] = periodDef.years.split('-').map(y => 
          y === 'present' ? new Date().getFullYear() : parseInt(y)
        );
        if (year < start || year > end) return false;
      }
    } else {
      return false;
    }
  }

  // Filter by instrument
  if (filters.instrument) {
    const instrumentName = INSTRUMENTS.find(i => i.id === filters.instrument)?.name;
    if (instrumentName) {
      const hasInstrument = work.instruments.some(i => 
        i.toLowerCase().includes(filters.instrument) ||
        i.toLowerCase().includes(instrumentName.toLowerCase())
      );
      if (!hasInstrument) return false;
    }
  }

  return true;
}

export async function getWorkDetails(pageTitle) {
  const cacheKey = `work-${pageTitle}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  try {
    const response = await axios.get(IMSLP_API, {
      params: {
        action: 'parse',
        page: pageTitle,
        prop: 'wikitext|images|categories',
        format: 'json'
      },
      timeout: 30000
    });

    const data = response.data?.parse;
    if (!data) return null;

    const wikitext = data.wikitext?.['*'] || '';
    const categories = data.categories?.map(c => c['*']) || [];
    const images = data.images || [];

    const workInfo = parseWorkInfo(wikitext, pageTitle, categories);
    workInfo.pageId = data.pageid;
    workInfo.pageTitle = pageTitle;

    // Get actual file URLs
    workInfo.files = await getFileUrls(images, wikitext);

    cache.set(cacheKey, workInfo);
    return workInfo;
  } catch (error) {
    console.error('Error getting work details:', error.message);
    return null;
  }
}

async function getFileUrls(images, wikitext) {
  const files = [];
  
  // Extract file references from wikitext
  const fileRefs = [];
  const matches = wikitext.matchAll(/\[\[(File:[^\]|]+)/gi);
  for (const match of matches) {
    fileRefs.push(match[1]);
  }

  // Add images that might be PDFs
  for (const img of images) {
    if (!fileRefs.includes(`File:${img}`)) {
      fileRefs.push(`File:${img}`);
    }
  }

  // Get URLs for each file
  for (const fileRef of fileRefs.slice(0, 20)) {
    try {
      const response = await axios.get(IMSLP_API, {
        params: {
          action: 'query',
          titles: fileRef,
          prop: 'imageinfo',
          iiprop: 'url|size|mime',
          format: 'json'
        },
        timeout: 10000
      });

      const pages = response.data?.query?.pages;
      if (pages) {
        const page = Object.values(pages)[0];
        if (page.imageinfo?.[0]) {
          const info = page.imageinfo[0];
          files.push({
            name: fileRef.replace('File:', ''),
            url: info.url,
            size: info.size,
            mime: info.mime,
            type: getFileType(fileRef)
          });
        }
      }
    } catch (error) {
      console.error(`Error getting URL for ${fileRef}:`, error.message);
    }
  }

  return files;
}

export async function getRecordings(filters) {
  const cacheKey = `recordings-${JSON.stringify(filters)}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  // Search for works and filter to only those with recordings
  const works = await searchWorks(filters, 'recordings');
  
  const recordings = [];
  
  for (const work of works) {
    if (work.hasRecordings) {
      const details = await getWorkDetails(work.pageTitle);
      if (details) {
        const audioFiles = details.files.filter(f => f.type === 'recording');
        for (const file of audioFiles) {
          recordings.push({
            id: `${work.pageId}-${file.name}`,
            workTitle: work.title,
            composer: work.composer,
            compositionDate: work.compositionDate,
            fileName: file.name,
            url: file.url,
            mime: file.mime,
            period: work.period
          });
        }
      }
    }
  }

  cache.set(cacheKey, recordings);
  return recordings;
}

export async function proxyDownload(url, credentials, res) {
  try {
    // Fix protocol-relative URLs (starting with //)
    let normalizedUrl = url;
    if (url.startsWith('//')) {
      normalizedUrl = 'https:' + url;
    } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
      normalizedUrl = 'https://' + url;
    }
    
    console.log('Proxying URL:', normalizedUrl);
    
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Referer': 'https://imslp.org/'
    };
    
    // Add authentication if available
    if (credentials) {
      // IMSLP uses cookie-based auth, but for API we might need different approach
      // This is a simplified version
    }

    const response = await axios.get(normalizedUrl, {
      responseType: 'stream',
      headers,
      timeout: 60000
    });

    res.setHeader('Content-Type', response.headers['content-type']);
    if (response.headers['content-length']) {
      res.setHeader('Content-Length', response.headers['content-length']);
    }
    if (response.headers['content-disposition']) {
      res.setHeader('Content-Disposition', response.headers['content-disposition']);
    }
    
    response.data.pipe(res);
  } catch (error) {
    console.error('Error proxying file:', error.message);
    throw error;
  }
}