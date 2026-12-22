# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM node:24-bookworm AS browser
WORKDIR /web
COPY web/ ./
RUN npm ci && npm run build
FROM --platform=$BUILDPLATFORM golang:1.27-bookworm AS build
WORKDIR /src
COPY go.mod go.sum ./
COPY cmd/ ./cmd/
COPY internal/ ./internal/
COPY db/ ./db/
COPY --from=browser /web/assets.go ./web/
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
