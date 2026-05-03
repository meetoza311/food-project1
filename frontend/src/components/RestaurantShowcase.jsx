import { Box, Container, Grid, Paper, Stack, Typography, Chip, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] } }),
};

export default function RestaurantShowcase({ site, categories, products, topSlot, showMenuHighlights = true }) {
  const byCat = (cid) => products.filter((p) => p.category_id === cid);

  return (
    <Box sx={{ overflow: 'hidden' }}>
      {topSlot}
      <Box
        className="amba-hero"
        sx={{
          background: 'linear-gradient(135deg, #1a0a2e 0%, #2E294E 40%, #4a1942 100%)',
          color: '#fff',
          py: { xs: 4, sm: 6, md: 8 },
          position: 'relative',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle at 20% 20%, rgba(255,107,53,0.25), transparent 45%)',
            pointerEvents: 'none',
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, px: { xs: 2, sm: 3 } }}>
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
            <motion.div custom={0} variants={fadeUp}>
              <Typography variant="overline" sx={{ letterSpacing: 4, color: 'rgba(255,255,255,0.7)' }}>
                Welcome
              </Typography>
            </motion.div>
            <motion.div custom={1} variants={fadeUp}>
              <Typography variant="h2" sx={{ fontWeight: 900, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.1, mb: 1 }}>
                {site.restaurant_name}
              </Typography>
            </motion.div>
            <motion.div custom={2} variants={fadeUp}>
              <Typography variant="h5" sx={{ fontWeight: 500, opacity: 0.92, maxWidth: 720 }}>
                {site.tagline}
              </Typography>
            </motion.div>
            <motion.div custom={3} variants={fadeUp}>
              <Typography sx={{ mt: 2, maxWidth: 720, opacity: 0.88, lineHeight: 1.7 }}>
                {site.description}
              </Typography>
            </motion.div>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 3 }}>
              {site.hours_text && (
                <Chip icon={<AccessTimeIcon sx={{ color: '#fff !important' }} />} label={site.hours_text} sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
              )}
              {site.phone && (
                <Chip icon={<PhoneIcon sx={{ color: '#fff !important' }} />} label={site.phone} component="a" href={`tel:${site.phone}`} clickable sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
              )}
              {site.email && (
                <Chip icon={<EmailIcon sx={{ color: '#fff !important' }} />} label={site.email} component="a" href={`mailto:${site.email}`} clickable sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
              )}
            </Stack>
          </motion.div>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 4, md: 5 }, px: { xs: 2, sm: 3 } }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: showMenuHighlights ? 5 : 12 }}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55 }}
            >
              <Paper
                elevation={0}
                className="amba-card-rise"
                sx={{
                  p: { xs: 2, sm: 3 },
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  height: '100%',
                  background: 'linear-gradient(180deg, #fff 0%, #faf8ff 100%)',
                  transition: 'box-shadow 0.25s ease, transform 0.25s ease',
                  '&:hover': { boxShadow: '0 12px 40px rgba(46, 41, 78, 0.08)' },
                }}
              >
                <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 2 }}>
                  <LocationOnIcon color="primary" />
                  <Typography variant="h6" fontWeight={800}>
                    Visit us
                  </Typography>
                </Stack>
                <Typography color="text.secondary" sx={{ whiteSpace: 'pre-line', mb: 2 }}>
                  {site.address}
                </Typography>
                {site.map_embed_url && (
                  <Box
                    component="iframe"
                    title="Map"
                    src={site.map_embed_url}
                    sx={{ width: '100%', height: { xs: 200, sm: 220, md: 260 }, border: 0, borderRadius: 2, display: 'block' }}
                  />
                )}
                {!showMenuHighlights && (
                  <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 2, mb: 1.5 }}>
                      Full menu with photos lives on the public page (same as customers see).
                    </Typography>
                    <Button
                      component={Link}
                      to="/home"
                      variant="contained"
                      color="primary"
                      startIcon={<RestaurantMenuIcon />}
                      sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                    >
                      Open public menu
                    </Button>
                  </motion.div>
                )}
              </Paper>
            </motion.div>
          </Grid>
          {showMenuHighlights && (
            <Grid size={{ xs: 12, md: 7 }}>
              <Typography variant="h5" fontWeight={800} color="secondary" gutterBottom>
                Menu highlights
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Live from our kitchen — prices and availability update in real time.
              </Typography>
              {categories.map((c, ci) => {
                const items = byCat(c.id);
                if (!items.length) return null;
                return (
                  <Box key={c.id} sx={{ mb: 3 }}>
                    <Typography variant="subtitle1" fontWeight={800} color="primary" sx={{ mb: 1.5 }}>
                      {c.name}
                    </Typography>
                    <Grid container spacing={1.5}>
                      {items.map((p, pi) => (
                        <Grid key={p.id} size={{ xs: 6, sm: 4 }}>
                          <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: '-40px' }}
                            transition={{ delay: (ci + pi) * 0.03, duration: 0.35 }}
                            whileHover={{ y: -4, transition: { duration: 0.2 } }}
                          >
                            <Paper
                              className="amba-card-rise"
                              sx={{
                                borderRadius: 2,
                                overflow: 'hidden',
                                height: '100%',
                                border: '1px solid',
                                borderColor: 'divider',
                                transition: 'box-shadow 0.25s, transform 0.25s',
                                '&:hover': { boxShadow: 8 },
                              }}
                            >
                              <Box
                                component="img"
                                src={p.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80'}
                                alt=""
                                sx={{ width: '100%', height: { xs: 100, sm: 120 }, objectFit: 'cover', display: 'block' }}
                              />
                              <Box sx={{ p: 1.5 }}>
                                <Typography fontWeight={700} fontSize="0.95rem">
                                  {p.name}
                                </Typography>
                                <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
                                  <Typography variant="caption" color="primary" fontWeight={800}>
                                    ₹{Number(p.price).toFixed(0)}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={`In stock: ${Number(p.stock_quantity ?? 0)}`}
                                    variant="outlined"
                                    sx={{ height: 22, fontWeight: 700, fontSize: '0.7rem' }}
                                  />
                                </Stack>
                              </Box>
                            </Paper>
                          </motion.div>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                );
              })}
            </Grid>
          )}
        </Grid>
      </Container>
    </Box>
  );
}
