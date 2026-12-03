# tech stack backend pake golang
FROM golang:1.25-alpine 

WORKDIR /app

# pakai air karena ada file .air.toml
RUN go install github.com/air-verse/air@latest

# copy file mod terus download library dan dependencies
COPY go.mod go.sum ./
RUN go mod download

# copy semua file project ke container
COPY . .

# buka port 8080 buat akses app
EXPOSE 8080

# run
CMD ["air", "-c", ".air.toml"]