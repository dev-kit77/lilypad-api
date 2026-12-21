# Start with base postgres image
FROM postgres:16-trixie

# Install postgis
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-16-postgis-3 \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*

#setup db extention init script
RUN mkdir -p /docker-entrypoint-initdb.d
COPY ex_init.sh /docker-entrypoint-initdb.d/10_ex_init.sh
RUN chmod +x /docker-entrypoint-initdb.d/10_ex_init.sh
