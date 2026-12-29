import type { ChatMessageInterface } from '@/types';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

export const API_ROUTES = {
  session: '/api/session/',
  queries: '/api/queries/',
  messages: '/api/messages/',
} as const;

// Injected by Vite from package.json
export const APP_VERSION = __APP_VERSION__;

export const MAX_FOLLOW_UP_QUESTIONS = 2;

export const SESSION_TOKEN_STORAGE_KEY = 'communityResourceFinder.sessionToken';

export const ERROR_MESSAGES = {
  INVALID_ACCESS_CODE: 'That access code is not valid. Please try again.',
  EMPTY_CODE: 'Please, enter the code.',
  NETWORK_ERROR: 'Something went wrong. Please check your connection and try again.',
  GENERIC_ERROR: 'Something went wrong. Please try again.',
  SESSION_EXPIRED: 'Your session expired. Please enter the access code again.',
  EMPTY_FOLLOW_UP: 'Please, type a question before sending.',
  FOLLOW_UP_LIMIT_REACHED:
    "You've reached the follow-up limit for this conversation. Record a new message to start another one.",
  INVALID_CONVERSATION: "This conversation can't be continued. Please record a new message.",
} as const;

export const WELCOME_CHAT_MESSAGE: ChatMessageInterface = {
  id: 'welcome',
  role: 'assistant',
  text: "Record what the person shares about their situation, and I'll help put together an action plan using community resources in this area.",
};

// /api/queries/ only returns a transcript + plan, no conversational reply text
export const PLAN_READY_MESSAGE = "Here's a plan based on what you shared:";

// like /api/messages/ does, so this is the assistant bubble shown alongside it.
export const FOLLOW_UP_INPUT_PLACEHOLDER = 'Ask a follow-up question…';

// Landing page
export const LANDING_SECTION_IDS = {
  howItWorks: 'how-it-works',
} as const;

const ACCESS_CODE_REQUEST_SUBJECT = 'Access code - Community Resources Finder';

export const LANDING_LINKS = {
  requestAccessCode: `mailto:brunocesano20@gmail.com?subject=${encodeURIComponent(ACCESS_CODE_REQUEST_SUBJECT)}`,
  github: 'https://github.com/bcesano20/community-resource-finder-platform',
} as const;

export const HOW_IT_WORKS_VIDEO = {
  src: '/how-to-work.mp4',
  poster: '/how-to-work-thumbnail.jpg',
} as const;
