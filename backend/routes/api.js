import express from 'express';
import { 
  searchWorks, 
  getWorkDetails, 
  getRecordings,
  getCategories,
  getComposers,
  proxyDownload
} from '../services/imslpService.js';

const router = express.Router();

// Get available filter categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await getCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Get composers list
router.get('/composers', async (req, res) => {
  try {
    const { letter, instrument, period } = req.query;
    const composers = await getComposers(letter, instrument, period);
    res.json(composers);
  } catch (error) {
    console.error('Error fetching composers:', error);
    res.status(500).json({ error: 'Failed to fetch composers' });
  }
});

// Search works with filters
router.post('/search', async (req, res) => {
  try {
    const { filters, type } = req.body;
    
    if (!filters || Object.keys(filters).length === 0) {
      return res.status(400).json({ error: 'At least one filter is required' });
    }
    
    const results = await searchWorks(filters, type);
    res.json(results);
  } catch (error) {
    console.error('Error searching works:', error);
    res.status(500).json({ error: 'Failed to search works' });
  }
});

// Get work details
router.get('/work/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const details = await getWorkDetails(id);
    res.json(details);
  } catch (error) {
    console.error('Error fetching work details:', error);
    res.status(500).json({ error: 'Failed to fetch work details' });
  }
});

// Get recordings with filters
router.post('/recordings', async (req, res) => {
  try {
    const { filters } = req.body;
    
    if (!filters || Object.keys(filters).length === 0) {
      return res.status(400).json({ error: 'At least one filter is required' });
    }
    
    const recordings = await getRecordings(filters);
    res.json(recordings);
  } catch (error) {
    console.error('Error fetching recordings:', error);
    res.status(500).json({ error: 'Failed to fetch recordings' });
  }
});

// Proxy download/stream
router.get('/proxy', async (req, res) => {
  try {
    const { url } = req.query;
    const credentials = req.session.imslpCredentials;
    await proxyDownload(url, credentials, res);
  } catch (error) {
    console.error('Error proxying file:', error);
    res.status(500).json({ error: 'Failed to fetch file' });
  }
});

export default router;