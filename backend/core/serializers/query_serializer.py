from django.core.files.uploadedfile import UploadedFile
from rest_framework import serializers

from core.helpers.constants import AUDIO_CONTENT_TYPE_PREFIX, MAX_AUDIO_SIZE_BYTES
from core.helpers.error_messages import ERROR_MESSAGES
from core.helpers.exceptions import AudioTooLargeError


class QueryRequestSerializer(serializers.Serializer):
    # FileField already rejects empty files, so only the message is customized.
    audio = serializers.FileField(error_messages={"empty": ERROR_MESSAGES["EMPTY_AUDIO"]})

    def validate_audio(self, audio: UploadedFile) -> UploadedFile:
        if not (audio.content_type or "").startswith(AUDIO_CONTENT_TYPE_PREFIX):
            raise serializers.ValidationError(ERROR_MESSAGES["INVALID_AUDIO_TYPE"])

        # Not a ValidationError, which would always be a 400: DRF lets this one
        # through to custom_exception_handler, which maps it to a 413.
        if audio.size > MAX_AUDIO_SIZE_BYTES:
            raise AudioTooLargeError()

        return audio


class ResourceSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    category = serializers.CharField()
    description = serializers.CharField()
    address = serializers.CharField()
    phone = serializers.CharField()
    hours = serializers.CharField()


class PlanStepSerializer(serializers.Serializer):
    resource = ResourceSerializer()
    why = serializers.CharField()
    next_step = serializers.CharField()


class PlanSerializer(serializers.Serializer):
    steps = PlanStepSerializer(many=True)
    follow_up_questions = serializers.ListField(child=serializers.CharField())


class QueryResponseSerializer(serializers.Serializer):
    transcript = serializers.CharField()
    plan = PlanSerializer()
    conversation_token = serializers.CharField()
