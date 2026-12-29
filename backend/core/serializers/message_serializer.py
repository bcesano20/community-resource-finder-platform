from rest_framework import serializers

from core.serializers.query_serializer import PlanSerializer


class ChatHistoryEntrySerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=["volunteer", "assistant"])
    text = serializers.CharField()


class MessageRequestSerializer(serializers.Serializer):
    question = serializers.CharField()
    history = ChatHistoryEntrySerializer(many=True, required=False, default=list)
    conversation_token = serializers.CharField()

    def to_internal_value(self, data: dict) -> dict:
        validated = super().to_internal_value(data)

        # plan_service.generate_followup_response expects history already in
        # Anthropic's {role: "user" | "assistant", content} shape. The history
        # is only context for Claude: the follow-up limit is enforced by
        # conversation_service, never derived from what the client sends.
        anthropic_history = [
            {
                "role": "user" if entry["role"] == "volunteer" else "assistant",
                "content": entry["text"],
            }
            for entry in validated["history"]
        ]

        return {
            "question": validated["question"],
            "history": anthropic_history,
            "conversation_token": validated["conversation_token"],
        }


class MessageResponseSerializer(serializers.Serializer):
    reply = serializers.CharField()
    plan = PlanSerializer(allow_null=True)
