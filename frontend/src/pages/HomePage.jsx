import { useEffect, useState } from 'react';
import { Box, Chip, CircularProgress, Stack, Typography, Paper, Avatar, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import axios from 'axios';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { API_BASE_URL } from '../config/urls';
import RestaurantShowcase from '../components/RestaurantShowcase';
import { ROLE_LABELS } from '../utils/constants';
import { roleNamesOf } from '../utils/userRoles';

function roleLabel(name) {
  if (typeof name === 'string') return ROLE_LABELS[name] || name;
  return ROLE_LABELS[name?.name] || name?.name || '';
}

export default function HomePage() {
  const user = useSelector((s) => s.auth.user);
  const [site, setSite] = useState(null);
  const [menu, setMenu] = useState({ categories: [], products: [] });
  const [loading, setLoading] = useState(true);
  const roleNames = roleNamesOf(user);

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
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const initial = (user?.full_name || '?').trim().charAt(0).toUpperCase();

  const top = (
    <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 2 }}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Paper
          elevation={0}
          className="amba-welcome-strip"
          sx={{
            p: 2,
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            background: 'linear-gradient(120deg, rgba(255,107,53,0.08) 0%, rgba(46,41,78,0.06) 50%, rgba(255,255,255,0.95) 100%)',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              sx={{
                width: 48,
                height: 48,
                fontWeight: 800,
                bgcolor: 'secondary.main',
                boxShadow: '0 4px 14px rgba(46,41,78,0.25)',
              }}
            >
              {initial}
            </Avatar>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 0.5 }}>
                Signed in
              </Typography>
              <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.2 }}>
                {user?.full_name}
              </Typography>
              <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.75 }}>
                {roleNames.map((name) => (
                  <Chip key={name} label={roleLabel(name)} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                ))}
              </Stack>
            </Box>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420, alignSelf: { sm: 'center' } }}>
            Use the <strong>top bar</strong> for Dashboard, Orders, Kitchen, and Order desk — no duplicate shortcuts here.
          </Typography>
          <Button
            component={Link}
            to="/home"
            size="small"
            variant="outlined"
            endIcon={<OpenInNewIcon sx={{ fontSize: 18 }} />}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, textTransform: 'none', borderRadius: 2 }}
          >
            Customer view
          </Button>
        </Paper>
      </motion.div>
    </Box>
  );

  return (
    <RestaurantShowcase
      site={site}
      categories={menu.categories}
      products={menu.products}
      topSlot={top}
      showMenuHighlights={false}
    />
  );
}
