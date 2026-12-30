# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS browser
WORKDIR /web
COPY web/ ./
COPY data/ruimtes.json data/taakobjecten.json data/woningvormen.json data/planten-en-decor.json /data/
RUN npm ci && npm run build
FROM --platform=$BUILDPLATFORM golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa AS build
WORKDIR /src
COPY . .
COPY --from=browser /web/dist ./web/dist
ARG TARGETOS
ARG TARGETARCH
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -mod=readonly -trimpath -ldflags="-s -w" -o /out/samenthuis ./cmd/samenthuis

FROM scratch
LABEL nl.samenthuis.stage="stateful"
COPY --from=build /out/samenthuis /samenthuis
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
USER 10001:10001
ENV ST_LISTEN=0.0.0.0:8080
ENV ST_DB=/data/home.db
EXPOSE 8080
ENTRYPOINT ["/samenthuis"]
CMD ["serve"]
