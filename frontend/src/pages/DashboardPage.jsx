import { useEffect, useState } from 'react';
import {
  Typography,
  Grid,
  Paper,
  Stack,
  TextField,
  Button,
  Box,
  Container,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../api/client';

const COLORS = ['#FF6B35', '#2E294E', '#1B998B', '#FFB347', '#6B5B95'];

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

export default function DashboardPage() {
  const theme = useTheme();
  const smDown = useMediaQuery(theme.breakpoints.down('sm'));
  const chartHMain = smDown ? 220 : 300;
  const chartHLine = smDown ? 200 : 280;
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [from, setFrom] = useState(todayYmd);
  const [to, setTo] = useState(todayYmd);

  const load = (params = {}) => {
    setErr(null);
    api
      .get('/api/dashboard/stats', { params })
      .then(({ data: d }) => setData(d))
      .catch((e) => setErr(e.response?.data?.error || e.message));
  };

  useEffect(() => {
    const t = todayYmd();
    setFrom(t);
    setTo(t);
    load({ date_from: t, date_to: t });
  }, []);

  const applyRange = () => {
    if (!from || !to) return;
    load({ date_from: from, date_to: to });
  };

  const resetToday = () => {
    const t = todayYmd();
    setFrom(t);
    setTo(t);
    load({ date_from: t, date_to: t });
  };

  if (err) return <Typography color="error">{err}</Typography>;
  if (!data) return <Typography sx={{ p: 2 }}>Loading…</Typography>;

  const barData = data.month.topSelling.slice(0, 8);
  const pieData = barData.map((x) => ({ name: x.name, value: x.qty }));
  const lineData = data.month.revenueTrend;
  const custom = data.customRange;

  return (
    <Container maxWidth="lg" disableGutters sx={{ px: { xs: 0, sm: 2 } }}>
      <Stack spacing={3}>
        <Typography variant="h4" fontWeight={800} color="secondary" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
          Dashboard
        </Typography>

        <Paper
          className="amba-filter-panel"
          elevation={0}
          sx={{
            p: 2.5,
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            background: 'linear-gradient(135deg, #fff 0%, #faf8ff 100%)',
          }}
        >
          <Typography variant="subtitle1" fontWeight={800} gutterBottom>
            Custom date range
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Defaults to <strong>today</strong> for both fields. Adjust and apply to compare revenue and top items for any period.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'flex-end' }} flexWrap="wrap">
            <TextField
              type="date"
              label="From"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              sx={{ minWidth: 170 }}
            />
            <TextField
              type="date"
              label="To"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              sx={{ minWidth: 170 }}
            />
            <Button variant="contained" onClick={applyRange} disabled={!from || !to} size="medium" sx={{ borderRadius: 2, textTransform: 'none', px: 2.5 }}>
              Apply range
            </Button>
            <Button onClick={resetToday} size="medium" sx={{ borderRadius: 2, textTransform: 'none' }}>
              Today only
            </Button>
          </Stack>
          {custom && (
            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: 2,
                bgcolor: 'action.hover',
                border: '1px dashed',
                borderColor: 'divider',
              }}
            >
              <Typography variant="body2" color="text.secondary">
                <strong>Selected range:</strong> {custom.orderCount} orders · ₹{custom.revenue.toFixed(2)} revenue
              </Typography>
              {custom.topSelling?.length > 0 && (
                <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                  Top items: {custom.topSelling.slice(0, 5).map((x) => `${x.name} (${x.qty})`).join(' · ')}
                </Typography>
              )}
            </Box>
          )}
        </Paper>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Paper className="amba-stat-card" sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Typography color="text.secondary" variant="body2">
                Orders today
              </Typography>
              <Typography variant="h4" fontWeight={800}>
                {data.today.orderCount}
              </Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Paper className="amba-stat-card" sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Typography color="text.secondary" variant="body2">
                Revenue today (₹)
              </Typography>
              <Typography variant="h4" fontWeight={800}>
                {data.today.revenue.toFixed(0)}
              </Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Paper className="amba-stat-card" sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Typography color="text.secondary" variant="body2">
                Month revenue (₹)
              </Typography>
              <Typography variant="h4" fontWeight={800}>
                {data.month.revenue.toFixed(0)}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Paper sx={{ p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" gutterBottom fontWeight={800}>
                Top items (month)
              </Typography>
              <ResponsiveContainer width="100%" height={chartHMain}>
                <BarChart data={barData} margin={{ bottom: smDown ? 48 : 32, left: smDown ? 0 : 4, right: 8 }}>
                  <XAxis dataKey="name" tick={{ fontSize: smDown ? 9 : 10 }} interval={0} angle={smDown ? -35 : -20} textAnchor="end" height={smDown ? 80 : 70} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="qty" fill="#FF6B35" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Paper sx={{ p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" gutterBottom fontWeight={800}>
                Mix
              </Typography>
              <ResponsiveContainer width="100%" height={chartHMain}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={smDown ? 72 : 90} label={!smDown}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Paper sx={{ p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" gutterBottom fontWeight={800}>
                Revenue by day (this month)
              </Typography>
              <ResponsiveContainer width="100%" height={chartHLine}>
                <LineChart data={lineData} margin={{ left: smDown ? -12 : 0, right: 8 }}>
                  <XAxis dataKey="date" tick={{ fontSize: smDown ? 9 : 10 }} />
                  <YAxis />
                  <Tooltip formatter={(v) => [`₹${v}`, '']} />
                  <Line type="monotone" dataKey="revenue" stroke="#1B998B" strokeWidth={3} dot />
                </LineChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
        </Grid>
      </Stack>
    </Container>
  );
}
