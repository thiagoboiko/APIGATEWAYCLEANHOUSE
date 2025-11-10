const express = require('express');
const axios = require('axios');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const app = express();

// ==================== CONFIGURAÇÕES ====================
const PORT = process.env.PORT || 3000;

// URLs dos microserviços
const AGENDAMENTOS_SERVICE = process.env.AGENDAMENTOS_URL || 'http://localhost:3001';
const PROFISSIONAIS_SERVICE = process.env.PROFISSIONAIS_URL || 'http://localhost:3002';

// ==================== MIDDLEWARES ====================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Middleware de timeout
app.use((req, res, next) => {
  req.setTimeout(30000); // 30 segundos
  next();
});

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    services: {
      agendamentos: AGENDAMENTOS_SERVICE,
      profissionais: PROFISSIONAIS_SERVICE
    }
  });
});

// ==================== FUNÇÃO AUXILIAR DE PROXY ====================
const proxyRequest = async (serviceUrl, path, method, data = null, params = null) => {
  try {
    const config = {
      method,
      url: `${serviceUrl}${path}`,
      timeout: 25000,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (data) config.data = data;
    if (params) config.params = params;

    const response = await axios(config);
    return {
      success: true,
      data: response.data,
      status: response.status
    };
  } catch (error) {
    console.error(`Erro ao chamar ${serviceUrl}${path}:`, error.message);
    
    if (error.response) {
      return {
        success: false,
        error: error.response.data,
        status: error.response.status
      };
    }
    
    return {
      success: false,
      error: {
        message: 'Serviço indisponível',
        details: error.message
      },
      status: 503
    };
  }
};

// ==================== ROTAS AGENDAMENTOS ====================

// Lista todos os agendamentos
app.get('/api/agendamentos', async (req, res) => {
  const result = await proxyRequest(
    AGENDAMENTOS_SERVICE,
    '/api/agendamentos',
    'GET',
    null,
    req.query
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Busca agendamento por ID
app.get('/api/agendamentos/:id', async (req, res) => {
  const result = await proxyRequest(
    AGENDAMENTOS_SERVICE,
    `/api/agendamentos/${req.params.id}`,
    'GET'
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Cria novo agendamento
app.post('/api/agendamentos', async (req, res) => {
  const result = await proxyRequest(
    AGENDAMENTOS_SERVICE,
    '/api/agendamentos',
    'POST',
    req.body
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Atualiza agendamento
app.put('/api/agendamentos/:id', async (req, res) => {
  const result = await proxyRequest(
    AGENDAMENTOS_SERVICE,
    `/api/agendamentos/${req.params.id}`,
    'PUT',
    req.body
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Remove agendamento
app.delete('/api/agendamentos/:id', async (req, res) => {
  const result = await proxyRequest(
    AGENDAMENTOS_SERVICE,
    `/api/agendamentos/${req.params.id}`,
    'DELETE'
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Cria agendamento via evento
app.post('/api/agendamentos/evento', async (req, res) => {
  const result = await proxyRequest(
    AGENDAMENTOS_SERVICE,
    '/api/agendamentos/evento',
    'POST',
    req.body
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// ==================== ROTAS PROFISSIONAIS ====================

// Lista todos os profissionais
app.get('/api/profissionais', async (req, res) => {
  const result = await proxyRequest(
    PROFISSIONAIS_SERVICE,
    '/api/profissionais',
    'GET',
    null,
    req.query
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Busca profissional por ID
app.get('/api/profissionais/:id', async (req, res) => {
  const result = await proxyRequest(
    PROFISSIONAIS_SERVICE,
    `/api/profissionais/${req.params.id}`,
    'GET'
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Cria novo profissional
app.post('/api/profissionais', async (req, res) => {
  const result = await proxyRequest(
    PROFISSIONAIS_SERVICE,
    '/api/profissionais',
    'POST',
    req.body
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Atualiza profissional
app.put('/api/profissionais/:id', async (req, res) => {
  const result = await proxyRequest(
    PROFISSIONAIS_SERVICE,
    `/api/profissionais/${req.params.id}`,
    'PUT',
    req.body
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// Remove profissional
app.delete('/api/profissionais/:id', async (req, res) => {
  const result = await proxyRequest(
    PROFISSIONAIS_SERVICE,
    `/api/profissionais/${req.params.id}`,
    'DELETE'
  );
  
  res.status(result.status).json(result.success ? result.data : result.error);
});

// ==================== ROTAS COMPOSTAS (OPCIONAL) ====================

// Buscar agendamento com dados do profissional
app.get('/api/agendamentos/:id/completo', async (req, res) => {
  try {
    // Busca o agendamento
    const agendamentoResult = await proxyRequest(
      AGENDAMENTOS_SERVICE,
      `/api/agendamentos/${req.params.id}`,
      'GET'
    );

    if (!agendamentoResult.success) {
      return res.status(agendamentoResult.status).json(agendamentoResult.error);
    }

    // Busca os dados do profissional
    const profissionalId = agendamentoResult.data.profissionalId;
    const profissionalResult = await proxyRequest(
      PROFISSIONAIS_SERVICE,
      `/api/profissionais/${profissionalId}`,
      'GET'
    );

    // Retorna dados combinados
    res.status(200).json({
      agendamento: agendamentoResult.data,
      profissional: profissionalResult.success ? profissionalResult.data : null
    });
  } catch (error) {
    res.status(500).json({
      message: 'Erro ao buscar dados completos',
      error: error.message
    });
  }
});

// ==================== TRATAMENTO DE ERROS ====================
app.use((req, res) => {
  res.status(404).json({
    message: 'Rota não encontrada',
    path: req.path,
    method: req.method
  });
});

app.use((error, req, res, next) => {
  console.error('Erro não tratado:', error);
  res.status(500).json({
    message: 'Erro interno do servidor',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// ==================== INICIALIZAÇÃO ====================
app.listen(PORT, () => {
  console.log(`🚀 API Gateway rodando na porta ${PORT}`);
  console.log(`📋 Serviço de Agendamentos: ${AGENDAMENTOS_SERVICE}`);
  console.log(`👷 Serviço de Profissionais: ${PROFISSIONAIS_SERVICE}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;