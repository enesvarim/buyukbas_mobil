import apiClient from '@/lib/api';

// ─── MOCK DATA (DEMO MODU İÇİN) ──────────────────────────────────────────
const MOCKS = {
  farms: [{ id: 1, name: 'Örnek Çiftlik', location: 'Ankara' }],
  hayvans: [
    { id: 1, name: 'Sığır 01', earTag: 'TR-06-1234', breed: 'Holstein', species: 'Sığır', gender: 'Dişi', birthDate: '2021-05-10', weight: 450 },
    { id: 2, name: 'Sığır 02', earTag: 'TR-06-5678', breed: 'Jersey', species: 'Sığır', gender: 'Erkek', birthDate: '2020-11-20', weight: 520 },
    { id: 3, name: 'Sığır 03', earTag: 'TR-34-9900', breed: 'Simental', species: 'Sığır', gender: 'Dişi', birthDate: '2022-01-15', weight: 380 },
  ],
  alerts: [
    { id: 1, hayvanId: 1, alertType: 'Düşük Aktivite', severity: 'high', description: 'Hayvan normalden %40 daha az hareket ediyor.', isResolved: false, createdAt: new Date().toISOString(), hayvan: { name: 'Sığır 01', earTag: 'TR-06-1234' } },
    { id: 2, hayvanId: 2, alertType: 'Yüksek Sıcaklık', severity: 'medium', description: 'Vücut ısısı normalin üzerinde tespit edildi.', isResolved: false, createdAt: new Date().toISOString(), hayvan: { name: 'Sığır 02', earTag: 'TR-06-5678' } },
  ],
  sensors: [{ id: 1, name: 'DHT22-01', type: 'Temperature/Humidity', isActive: true }],
  readings: [
    { id: 1, sensorId: 1, readingType: 'Sıcaklık', value: 24.5, unit: '°C', createdAt: new Date().toISOString() },
    { id: 2, sensorId: 1, readingType: 'Nem', value: 55.2, unit: '%', createdAt: new Date().toISOString() },
  ]
};

const handleRequest = async (request: Promise<any>, mockData: any) => {
  try {
    return await request;
  } catch (error) {
    if (mockData) {
      console.warn('API hatası, mock veri dönülüyor:', error);
      return { data: mockData, isMock: true };
    }
    throw error;
  }
};

// ─── AUTH ──────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/api/auth/login', { email, password }),

  register: (email: string, userName: string, password: string) =>
    apiClient.post('/api/auth/register', { email, userName, password }),
};

// ─── FARMS ─────────────────────────────────────────────────────────────────
export const farmsApi = {
  getMyFarms: () => handleRequest(apiClient.get('/api/farms/my-farms'), MOCKS.farms),
  getById: (id: number) => handleRequest(apiClient.get(`/api/farms/${id}`), MOCKS.farms[0]),
  create: (data: object) => apiClient.post('/api/farms', data),
  update: (id: number, data: object) => apiClient.put(`/api/farms/${id}`, data),
  delete: (id: number) => apiClient.delete(`/api/farms/${id}`),
};

// ─── HAYVANS ───────────────────────────────────────────────────────────────
export const hayvansApi = {
  getAll: () => handleRequest(apiClient.get('/api/hayvans'), MOCKS.hayvans),
  getById: (id: number) => handleRequest(apiClient.get(`/api/hayvans/${id}`), MOCKS.hayvans[0]),
  getByFarm: (farmId: number) => handleRequest(apiClient.get(`/api/hayvans/farm/${farmId}`), MOCKS.hayvans),
  getByEarTag: (earTag: string) => handleRequest(apiClient.get(`/api/hayvans/ear-tag/${earTag}`), MOCKS.hayvans[0]),
  create: (data: object) => apiClient.post('/api/hayvans', data),
  update: (id: number, data: object) => apiClient.put(`/api/hayvans/${id}`, data),
  delete: (id: number) => apiClient.delete(`/api/hayvans/${id}`),
};

// ─── CAMERAS ───────────────────────────────────────────────────────────────
export const camerasApi = {
  getAll: () => apiClient.get('/api/cameras'),
  getByFarm: (farmId: number) => apiClient.get(`/api/cameras/farm/${farmId}`),
};

// ─── SENSORS ───────────────────────────────────────────────────────────────
export const sensorsApi = {
  getAll: () => handleRequest(apiClient.get('/api/sensors'), MOCKS.sensors),
  getByFarm: (farmId: number) => handleRequest(apiClient.get(`/api/sensors/farm/${farmId}`), MOCKS.sensors),
};

// ─── SENSOR READINGS ───────────────────────────────────────────────────────
export const sensorReadingsApi = {
  getAll: () => handleRequest(apiClient.get('/api/sensorreadings'), MOCKS.readings),
  getBySensor: (sensorId: number) => handleRequest(apiClient.get(`/api/sensorreadings/sensor/${sensorId}`), MOCKS.readings),
  getByDateRange: (startDate: string, endDate: string) =>
    handleRequest(apiClient.get('/api/sensorreadings/date-range', { params: { startDate, endDate } }), MOCKS.readings),
  getBySensorAndDateRange: (sensorId: number, startDate: string, endDate: string) =>
    handleRequest(apiClient.get(`/api/sensorreadings/sensor/${sensorId}/date-range`, {
      params: { startDate, endDate },
    }), MOCKS.readings),
};

// ─── DETECTED FRAMES ───────────────────────────────────────────────────────
export const detectedFramesApi = {
  getByHayvan: (hayvanId: number) =>
    handleRequest(apiClient.get(`/api/detectedhayvanframes/hayvan/${hayvanId}`), []),
  getByHayvanAndDateRange: (hayvanId: number, startDate: string, endDate: string) =>
    handleRequest(apiClient.get(`/api/detectedhayvanframes/hayvan/${hayvanId}/date-range`, {
      params: { startDate, endDate },
    }), []),
  getByDateRange: (startDate: string, endDate: string) =>
    handleRequest(apiClient.get('/api/detectedhayvanframes/date-range', { params: { startDate, endDate } }), []),
};

// ─── HEALTH ALERTS ─────────────────────────────────────────────────────────
export const healthAlertsApi = {
  getAll: () => handleRequest(apiClient.get('/api/healthalerts'), MOCKS.alerts),
  getUnresolved: () => handleRequest(apiClient.get('/api/healthalerts/unresolved'), MOCKS.alerts),
  getByHayvan: (hayvanId: number) => handleRequest(apiClient.get(`/api/healthalerts/hayvan/${hayvanId}`), MOCKS.alerts),
  update: (id: number, data: object) => apiClient.put(`/api/healthalerts/${id}`, data),
};

// ─── DAILY ACTIVITY ANALYSES ───────────────────────────────────────────────
export const dailyActivityApi = {
  getAll: () => handleRequest(apiClient.get('/api/dailyactivityanalyses'), []),
  getByHayvan: (hayvanId: number) =>
    handleRequest(apiClient.get(`/api/dailyactivityanalyses/hayvan/${hayvanId}`), []),
  getByDateRange: (startDate: string, endDate: string) =>
    handleRequest(apiClient.get('/api/dailyactivityanalyses/date-range', { params: { startDate, endDate } }), []),
};

