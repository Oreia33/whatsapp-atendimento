require('dotenv').config();
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const PORT = process.env.PORT || 3000;

// Verificação do webhook (Meta vai chamar isso para validar)
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  console.log('🔍 Verificação do webhook recebida');

  if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
    console.log('✅ Webhook verificado com sucesso!');
    res.status(200).send(challenge);
  } else {
    console.log('❌ Falha na verificação');
    res.sendStatus(403);
  }
});

// Receber mensagens do WhatsApp
app.post('/webhook', (req, res) => {
  const body = req.body;

  console.log('📨 Webhook recebido:', JSON.stringify(body, null, 2));

  if (body.object === 'whatsapp_business_account') {
    body.entry?.forEach(entry => {
      entry.changes?.forEach(change => {
        if (change.field === 'messages') {
          const message = change.value.messages?.[0];
          
          if (message) {
            console.log('💬 Nova mensagem:', {
              de: message.from,
              texto: message.text?.body,
              timestamp: new Date(message.timestamp * 1000).toLocaleString('pt-BR')
            });

            // AQUI você vai processar a mensagem
            // Salvar no banco, mostrar pro agente, etc.
          }
        }
      });
    });
    
    res.sendStatus(200);
  } else {
    res.sendStatus(404);
  }
});

// Rota para enviar mensagem (seus agentes vão usar isso)
app.post('/send-message', async (req, res) => {
  const { to, message } = req.body;

  if (!to || !message) {
    return res.status(400).json({ 
      error: 'Campos obrigatórios: to (número) e message (texto)' 
    });
  }

  try {
    const response = await axios({
      method: 'POST',
      url: `https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`,
      headers: {
        'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      data: {
        messaging_product: 'whatsapp',
        to: to,
        text: { body: message }
      }
    });

    console.log('✅ Mensagem enviada para:', to);
    res.json({ success: true, data: response.data });

  } catch (error) {
    console.error('❌ Erro ao enviar:', error.response?.data || error.message);
    res.status(500).json({ 
      error: error.response?.data || error.message 
    });
  }
});

// Rota de teste
app.get('/', (req, res) => {
  res.json({ 
    status: 'online', 
    message: 'Servidor WhatsApp funcionando!' 
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📱 WhatsApp API configurada`);
  console.log(`🔗 Webhook: http://localhost:${PORT}/webhook`);
});