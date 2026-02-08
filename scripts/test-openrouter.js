// import fetch from 'node-fetch'; // Native fetch in Node 18+

const API_KEY = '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';

async function testApi() {
    console.log('Testing OpenRouter API...');

    try {
        // 1. Check Model List
        console.log('Fetching model list...');
        const modelsResp = await fetch('https://openrouter.ai/api/v1/models', {
            headers: { 'Authorization': `Bearer ${API_KEY}` }
        });

        if (!modelsResp.ok) {
            console.error('Model list failed:', modelsResp.status, await modelsResp.text());
        } else {
            const models = await modelsResp.json();
            const freeModels = models.data.filter(m => m.id.includes('free') || (m.pricing && m.pricing.prompt === '0'));
            console.log('Total Models:', models.data.length);
            console.log('Free Models:', freeModels.length);

            console.log('\n--- Gemini Free Models ---');
            console.log(freeModels.filter(m => m.id.toLowerCase().includes('gemini')).map(m => m.id));

            console.log('\n--- Llama Free Models ---');
            console.log(freeModels.filter(m => m.id.toLowerCase().includes('llama')).map(m => m.id));

            console.log('\n--- Mistral Free Models ---');
            console.log(freeModels.filter(m => m.id.toLowerCase().includes('mistral')).map(m => m.id));
        }

    } catch (error) {
        console.error('Network/Script Error:', error);
    }
}

testApi();
