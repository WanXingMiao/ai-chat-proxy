export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: '只接受 POST 请求' });
  }

  try {
    const { message, systemPrompt, memory, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: '缺少 message 字段' });
    }

    const fullSystemPrompt = `${systemPrompt || '你是一个 helpful 的助手'}

【记忆档案】
${memory || '暂无长期记忆'}

【对话上下文】
${history ? history.map(h => `${h.role}: ${h.content}`).join('\n') : '新对话开始'}
`;

    const messages = [
      { role: 'system', content: fullSystemPrompt },
      ...(history || []),
      { role: 'user', content: message }
    ];

    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ZHIPU_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'glm-4',
        max_tokens: 2048,
        messages: messages,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(500).json({ error: 'API 错误', detail: errorText });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || '无回复';

    res.status(200).json({
      reply: reply,
      usage: data.usage || {},
      model: 'glm-4',
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
