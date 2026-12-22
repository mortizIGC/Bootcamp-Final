"""API endpoints of MedLog AI (Django REST Framework)."""
from django.conf import settings
from django.db import connection
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

from . import gemini
from .models import Logbook
from .serializers import LogbookSerializer


def exception_handler(exc, context):
    """Always returns {"detail": "..."} so the frontend can show the error message."""
    response = drf_exception_handler(exc, context)
    if response is not None and "detail" not in response.data:
        first = next(iter(response.data.items()), ("error", "Invalid data"))
        message = first[1][0] if isinstance(first[1], list) else first[1]
        response.data = {"detail": f"{first[0]}: {message}", "errors": response.data}
    return response


@api_view(["GET"])
def health(request):
    """Checks that the API is running and that the database answers."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        database = "ok"
    except Exception:
        database = "error"
    return Response({"status": "ok", "database": database, "model": settings.GEMINI_MODELS[0]})


@api_view(["POST"])
@parser_classes([MultiPartParser])
def digitize(request):
    """Receives the scanned PDF and returns the logbook read by the AI (not saved yet)."""
    files = request.FILES.getlist("files")
    if not files:
        return Response({"detail": "Upload a PDF file."}, status=status.HTTP_400_BAD_REQUEST)

    logbooks = []
    for file in files:
        if file.content_type != "application/pdf" and not file.name.lower().endswith(".pdf"):
            return Response({"detail": "Only PDF files are accepted."}, status=status.HTTP_400_BAD_REQUEST)
        if file.size > settings.MAX_FILE_MB * 1024 * 1024:
            return Response({"detail": f"The file is larger than {settings.MAX_FILE_MB} MB."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            data = gemini.read_logbook(file.read(), file.name)
        except Exception as error:
            return Response({"detail": str(error)}, status=status.HTTP_502_BAD_GATEWAY)

        # validate and clean what the AI returned (dates, times, numbers) without saving it
        serializer = LogbookSerializer(data={**data, "file_name": file.name})
        serializer.is_valid(raise_exception=True)
        logbooks.append(serializer.data)
    return Response({"logbooks": logbooks})


@api_view(["GET", "POST"])
def logbook_list(request):
    """GET: all the saved logbooks, newest first. POST: saves a reviewed logbook."""
    if request.method == "POST":
        serializer = LogbookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    logbooks = Logbook.objects.prefetch_related("medications")
    return Response({"logbooks": LogbookSerializer(logbooks, many=True).data})


@api_view(["DELETE"])
def logbook_detail(request, logbook_id):
    """Deletes a logbook and its medications."""
    get_object_or_404(Logbook, id=logbook_id).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
