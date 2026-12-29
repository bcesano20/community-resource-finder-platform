# Mirrors the frontend's helpers/constants.ts ERROR_MESSAGES where the same
# failure can surface on both sides.
ERROR_MESSAGES = {
    "INVALID_ACCESS_CODE": "That access code is not valid. Please try again.",
    "TRANSCRIPTION_FAILED": "We couldn't transcribe that recording. Please try again.",
    "PLAN_GENERATION_FAILED": "Something went wrong while building the plan. Please try again.",
    "INVALID_MODEL_RESPONSE": "Something went wrong while building the plan. Please try again.",
    "INVALID_SESSION_TOKEN": "Your session has expired. Please enter the access code again.",
    "GENERIC_ERROR": "Something went wrong. Please try again.",
    "INVALID_CONVERSATION_ERROR": (
        "This conversation can't be continued. Please record a new message."
    ),
    "FOLLOW_UP_LIMIT_REACHED_ERROR": (
        "You've reached the follow-up limit for this conversation. "
        "Record a new message to start another one."
    ),
}
