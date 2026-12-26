export { openai, withGatewayToken, AiNotConfiguredError } from "./client";
export {
  speechToText,
  transcribeWithTimestamps,
  textToSpeech,
  textToSpeechStream,
  type Voice,
} from "./audio/client";
export { characterSpeech, SPEECH_STYLES, type SpeechStyle } from "./audio/characters";
