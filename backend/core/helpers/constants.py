MAX_FOLLOW_UP_QUESTIONS = 2
MAX_PLAN_STEPS = 3

# Keys of REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"], shared with each view's throttle_scope.
THROTTLE_SCOPE_QUERIES = "queries"
THROTTLE_SCOPE_MESSAGES = "messages"
THROTTLE_SCOPE_DAILY = "daily"

SESSION_TOKEN_SALT = "core.session-token"
# "Short-lived" per backend/CLAUDE.md — long enough to cover a volunteer's
# shift of back-to-back conversations, short enough that a leaked token
# doesn't stay valid indefinitely.
SESSION_TOKEN_MAX_AGE_SECONDS = 60 * 60

# Whisper charges per minute of audio, so recordings are capped.
# The backend checks the size, not the duration: the frontend records at a fixed
# bitrate, so one follows from the other. These values must match the ones in
# the frontend's helpers/constants.ts.
MAX_RECORDING_SECONDS = 90
AUDIO_BITS_PER_SECOND = 32_000
# The bitrate is a target, not exact, and the file format adds some bytes.
# Without this margin, a normal full-length recording could be rejected.
AUDIO_SIZE_MARGIN = 1.25
# 450,000 bytes
MAX_AUDIO_SIZE_BYTES = int(AUDIO_BITS_PER_SECOND * MAX_RECORDING_SECONDS / 8 * AUDIO_SIZE_MARGIN)
AUDIO_CONTENT_TYPE_PREFIX = "audio/"

TRANSCRIPTION_MODEL = "whisper-1"
# Whisper infers the audio format from the filename's extension — the
# browser's Blob upload (useAudioRecorder) has no filename of its own, so a
# fixed name matching the recorder's `audio/webm` output is used instead.
TRANSCRIPTION_FILENAME = "recording.webm"
# Forced rather than auto-detected: Whisper's language detection is
# unreliable on short voice clips and can mislabel English audio.
TRANSCRIPTION_LANGUAGE = "en"

PLAN_MODEL = "claude-sonnet-5"
PLAN_MAX_TOKENS = 2048
PLAN_EFFORT = "high"

CONVERSATION_TOKEN_SALT = "core.conversation-token"
FOLLOW_UP_CACHE_PREFIX = "followups"
