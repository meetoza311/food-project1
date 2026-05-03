import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, Stack, Toolbar, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/urls';
import RestaurantShowcase from '../components/RestaurantShowcase';

export default function PublicHomePage() {
  const [site, setSite] = useState(null);
  const [menu, setMenu] = useState({ categories: [], products: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const base = API_BASE_URL;
    Promise.all([axios.get(`${base}/api/public/site`), axios.get(`${base}/api/public/menu`)])
      .then(([s, m]) => {
        setSite(s.data);
        setMenu(m.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !site) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  const top = (
    <Toolbar
      sx={{
        justifyContent: 'flex-end',
        flexWrap: 'wrap',
        gap: 1,
        py: { xs: 1, sm: 1.5 },
        px: { xs: 1, sm: 2 },
        minHeight: { xs: 48, sm: 56 },
        bgcolor: 'rgba(0,0,0,0.22)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <Button
        component={Link}
        to="/login"
        variant="contained"
        color="primary"
        size="medium"
        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, width: { xs: '100%', sm: 'auto' }, maxWidth: { xs: 280, sm: 'none' } }}
      >
        Staff login
      </Button>
    </Toolbar>
  );

  return <RestaurantShowcase site={site} categories={menu.categories} products={menu.products} topSlot={top} />;
}
