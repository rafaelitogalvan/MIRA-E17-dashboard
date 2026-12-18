FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py ./server.py
COPY p1_modelo ./p1_modelo
COPY p2_atlas ./p2_atlas
COPY p3_dashboard ./p3_dashboard
COPY results ./results
COPY dashboard/dist ./dashboard/dist
COPY dashboard/index.html ./dashboard/index.html
COPY docs ./docs

ENV MIRA_HOST=0.0.0.0
ENV PYTHONUNBUFFERED=1

EXPOSE 8765

CMD ["python", "server.py"]
