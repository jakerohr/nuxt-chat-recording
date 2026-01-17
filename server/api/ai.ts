import {
  createOpenAIModel,
  generateChatResponse,
} from '../services/ai-services';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { messages } = body;

  const id = messages.length.toString();

  const openaiApiKey = useRuntimeConfig().openaiApiKey;
  const openaiModel = createOpenAIModel(openaiApiKey);

  // Swap to ollama model to run locally
  // const ollamaModel = createOllamaModel();

  const response = await generateChatResponse(openaiModel, messages);

  return {
    id,
    role: 'assistant',
    content: response,
  };
});
