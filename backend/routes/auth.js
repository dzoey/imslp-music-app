import express from 'express';

const router = express.Router();

// Store credentials in session
router.post('/credentials', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  
  req.session.imslpCredentials = { username, password };
  res.json({ success: true, message: 'Credentials stored' });
});

// Check if credentials exist
router.get('/credentials', (req, res) => {
  const hasCredentials = !!req.session.imslpCredentials;
  res.json({ 
    hasCredentials,
    username: hasCredentials ? req.session.imslpCredentials.username : null
  });
});

// Clear credentials
router.delete('/credentials', (req, res) => {
  delete req.session.imslpCredentials;
  res.json({ success: true, message: 'Credentials cleared' });
});

export default router;