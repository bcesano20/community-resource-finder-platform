from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.authentication import SessionTokenAuthentication
from core.helpers.constants import THROTTLE_SCOPE_QUERIES
from core.serializers import QueryRequestSerializer, QueryResponseSerializer
from core.services.conversation_service import start_conversation
from core.services.plan_service import generate_plan
from core.services.transcription_service import transcribe_audio
from core.throttling import GlobalDailyThrottle, IPScopedRateThrottle


class QueryView(APIView):
    authentication_classes = [SessionTokenAuthentication]
    permission_classes = [IsAuthenticated]
    throttle_classes = [IPScopedRateThrottle, GlobalDailyThrottle]
    throttle_scope = THROTTLE_SCOPE_QUERIES

    def post(self, request: Request) -> Response:
        request_serializer = QueryRequestSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        transcript = transcribe_audio(request_serializer.validated_data["audio"])
        plan = generate_plan(transcript)

        # It creates after the correct plan creation to avoid open failed conversations
        conversation_token = start_conversation(request.user.session_id)

        response_serializer = QueryResponseSerializer(
            {"transcript": transcript, "plan": plan, "conversation_token": conversation_token}
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)
