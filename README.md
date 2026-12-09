# nest-deploy

A NestJS API that uploads files to **Amazon S3** and serves them through **presigned URLs**. It ships through a **Jenkins → Docker Hub → AWS EC2** CI/CD pipeline.

![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-multi--stage-2496ED?logo=docker&logoColor=white)
![Jenkins](https://img.shields.io/badge/CI%2FCD-Jenkins-D24939?logo=jenkins&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-S3%20%7C%20EC2-FF9900?logo=amazonwebservices&logoColor=white)

---

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [API](#api)
- [Docker](#docker)
- [CI/CD with Jenkins](#cicd-with-jenkins)
- [AWS setup](#aws-setup)
- [Scripts](#scripts)
- [Security notes](#security-notes)
- [Troubleshooting](#troubleshooting)

---

## Features

- **File upload to S3**: `POST /upload` accepts files up to 10 MB and stores each one under a random, collision-free key (`uploads/<uuid>.<ext>`).
- **Presigned URLs**: `GET /upload/presigned-url` returns a temporary link (valid for 1 hour) to view a private object.
- **Swagger / OpenAPI docs** at `/api/docs`, where you can try every endpoint, including file upload, from the browser.
- **Fail-fast configuration**: the app won't start if a required environment variable is missing.
- **Docker Compose dev environment** with hot reload.
- **Multi-stage Dockerfile**: a small production image with production dependencies only.
- **Jenkins pipeline**: build, push to Docker Hub, and deploy to EC2 over SSH.

## Architecture

```mermaid
flowchart LR
    Dev[Developer] -->|git push| GH[GitHub]
    GH -->|webhook| J[Jenkins]
    J -->|docker build + push| DH[(Docker Hub)]
    J -->|SSH: docker pull + run| EC2[EC2 instance<br/>port 5000]
    DH -.->|pull image| EC2
    Client[Client] -->|HTTP| EC2
    EC2 -->|PutObject / HeadObject<br/>presigned GetObject| S3[(Amazon S3)]
```

## Project structure

```text
.
├── src/
│   ├── main.ts                     # Bootstrap + Swagger setup
│   ├── app.module.ts               # Root module: config + upload
│   ├── app.controller.ts           # GET /  and  GET /just-test
│   ├── app.service.ts
│   ├── config/
│   │   └── env.validation.ts       # Fails startup on missing env vars
│   └── upload/
│       ├── upload.module.ts        # Multer (in-memory, 10 MB limit)
│       ├── upload.controller.ts    # Upload + presigned-URL endpoints
│       ├── upload.service.ts       # S3 client, upload, presigning
│       ├── upload.constants.ts     # Size limit, key prefix, URL expiry
│       └── *.dto.ts                # Response schemas (Swagger)
├── test/                           # e2e tests
├── Dockerfile                      # Stages: base → development → build → production
├── docker-compose.yml              # Local development with hot reload
├── Jenkinsfile                     # CI/CD pipeline
├── freestyle-deploy.md             # Alternative: Jenkins freestyle job script
└── .env.example                    # Template for your .env
```

## Getting started

### Prerequisites

- **Docker** with Compose **v2.24+** (recommended), *or* **Node.js 22+** and **pnpm 10+**
- An **S3 bucket** and AWS credentials that can access it. For local testing you can use an S3-compatible server instead; see `AWS_S3_ENDPOINT` below.

### 1. Configure environment

```bash
cp .env.example .env
# then edit .env: set AWS_REGION, AWS_S3_BUCKET and your credentials
```

### 2a. Run with Docker Compose (recommended)

```bash
docker compose up --build
```

- App: http://localhost:3000
- Swagger UI: http://localhost:3000/api/docs

The project folder is mounted into the container, so saving any file reloads the app automatically.

> **Added or removed a dependency?** The container keeps its own `node_modules`, so recreate it:
> ```bash
> docker compose up --build -V
> ```

### 2b. Run without Docker

```bash
pnpm install
pnpm start:dev
```

`.env` is loaded automatically through `@nestjs/config`.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Port the app listens on. Default `3000`. |
| `AWS_REGION` | **Yes** | Region of your S3 bucket, e.g. `ap-south-1`. |
| `AWS_S3_BUCKET` | **Yes** | Name of the bucket uploads are stored in. |
| `AWS_ACCESS_KEY_ID` | No* | AWS access key. |
| `AWS_SECRET_ACCESS_KEY` | No* | AWS secret key. |
| `AWS_S3_ENDPOINT` | No | Custom S3-compatible endpoint (e.g. LocalStack, MinIO). Leave empty for real AWS. |

\* Credentials are resolved by the AWS SDK's default chain: environment variables, then `~/.aws`, then the **EC2 instance IAM role**. On EC2, prefer an IAM role over access keys.

If a required variable is missing, the app exits at startup with:

```text
Error: Missing required environment variables: AWS_REGION, AWS_S3_BUCKET. See .env.example.
```

## API

Interactive docs: **`/api/docs`** (Swagger UI) · Raw spec: **`/api/docs-json`**

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Greeting message |
| `GET` | `/just-test` | Test endpoint used to check pipeline deploys |
| `POST` | `/upload` | Upload a file to S3 (multipart field `file`, max 10 MB) |
| `GET` | `/upload/presigned-url?key=<key>` | Get a temporary URL to view an uploaded file |

### Upload a file

```bash
curl -F "file=@./photo.jpg" http://localhost:3000/upload
```

```json
{
  "originalName": "photo.jpg",
  "key": "uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpg",
  "bucket": "your-bucket-name",
  "mimetype": "image/jpeg",
  "size": 121504,
  "url": "https://your-bucket-name.s3.ap-south-1.amazonaws.com/uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpg"
}
```

The original filename is never used as the S3 key; only its extension is kept. `url` works only if the bucket allows public reads. For private buckets, use a presigned URL.

### Get a presigned URL

Pass the `key` returned by `POST /upload`:

```bash
curl "http://localhost:3000/upload/presigned-url?key=uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpg"
```

```json
{
  "key": "uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpg",
  "url": "https://your-bucket-name.s3.ap-south-1.amazonaws.com/uploads/3f2b8c1e-...jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&...",
  "expiresIn": 3600,
  "expiresAt": "2026-12-09T11:00:00.000Z",
  "contentType": "image/jpeg",
  "size": 121504
}
```

Open `url` in a browser to view the file. Only keys under `uploads/` are accepted.

### Error responses

| Status | When |
|---|---|
| `400` | No file sent, missing `key`, or a key outside `uploads/` / containing `..` |
| `404` | The requested object doesn't exist |
| `413` | File larger than 10 MB |
| `500` | S3 request failed. Details are written to the server log, not returned to the client. |

Limits and the presigned URL lifetime are set in [`src/upload/upload.constants.ts`](src/upload/upload.constants.ts).

## Docker

The [`Dockerfile`](Dockerfile) has four stages:

| Stage | Purpose |
|---|---|
| `base` | Node 22 Alpine + pnpm + dependency manifests |
| `development` | All dependencies + source; runs `pnpm start:dev` (used by Compose) |
| `build` | Compiles TypeScript into `dist/` |
| `production` | Production dependencies + `dist/` only; runs `node dist/main.js` |

`production` is the **last stage**, so a plain `docker build` produces the production image:

```bash
docker build -t nest-deploy .
docker run -p 3000:3000 \
  -e AWS_REGION=ap-south-1 \
  -e AWS_S3_BUCKET=your-bucket-name \
  -e AWS_ACCESS_KEY_ID=... -e AWS_SECRET_ACCESS_KEY=... \
  nest-deploy
```

## CI/CD with Jenkins

The [`Jenkinsfile`](Jenkinsfile) defines a declarative pipeline, triggered by a GitHub webhook:

| Stage | What it does |
|---|---|
| `build` | Builds the image, tagged with `BUILD_NUMBER` and `latest` |
| `push` | Logs in to Docker Hub and pushes both tags |
| `deploy` | SSHes into EC2, pulls the new image, replaces the `nest-deploy` container (host port `5000` → container `3000`), and archives a `build-info-<n>.txt` artifact |
| `test` | Prints the deployed app's URL |
| `clean_workspace` | Wipes the Jenkins workspace |

### Jenkins requirements

- **Docker** installed on the Jenkins agent
- Plugins: Pipeline, Credentials Binding, SSH Credentials, Workspace Cleanup, GitHub
- Credentials:

  | ID | Type | Used for |
  |---|---|---|
  | `dockerhub-identity` | Username + password (use a Docker Hub access token) | Pushing images |
  | `ec2-ssh-key` | SSH username with private key | Deploying to EC2 |

- Pipeline settings in the `environment` block of the `Jenkinsfile`: `IMAGE`, `EC2_HOST`, `EC2_USER`

> **The container needs its environment variables on EC2.** Without `AWS_REGION` and `AWS_S3_BUCKET` the app exits at startup. Pass them in the deploy step's `docker run`, for example `-e AWS_REGION=... -e AWS_S3_BUCKET=...` or `--env-file /home/ubuntu/nest-deploy.env`, and give the instance an IAM role for credentials.

Prefer a freestyle job? See [`freestyle-deploy.md`](freestyle-deploy.md).

## AWS setup

### S3 bucket

1. Create a bucket in your region and keep **Block Public Access** enabled. Files are shared through presigned URLs, not public access.
2. Optionally, add a lifecycle rule to expire old objects under `uploads/`.

### IAM policy

Attach this policy to the EC2 instance role (or to the IAM user whose keys you use):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject"],
      "Resource": "arn:aws:s3:::your-bucket-name/uploads/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::your-bucket-name"
    }
  ]
}
```

`s3:ListBucket` lets S3 answer "not found" (404) for missing keys. Without it, S3 returns 403 and the presigned-URL endpoint responds with 500 instead of 404.

### EC2 instance

- Install Docker, and make sure the SSH user can run it (`sudo usermod -aG docker ubuntu`).
- **Security group:** allow `22` only from your IP / Jenkins server, and `5000` for the app.
- Attach the IAM role above. The app runs inside a Docker container, so set the instance's **metadata hop limit to 2**. Otherwise the container can't reach the role credentials:

  ```bash
  aws ec2 modify-instance-metadata-options \
    --instance-id <instance-id> --http-put-response-hop-limit 2 --http-endpoint enabled
  ```

## Scripts

| Command | Description |
|---|---|
| `pnpm start:dev` | Run in watch mode |
| `pnpm start:debug` | Run in watch mode with the debugger |
| `pnpm build` | Compile to `dist/` |
| `pnpm start:prod` | Run the compiled app |
| `pnpm lint` | Lint and auto-fix |
| `pnpm format` | Format with Prettier |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | End-to-end tests |
| `pnpm test:cov` | Test coverage |

## Security notes

- **The upload endpoints have no authentication.** Anyone who can reach the server can upload files to your bucket. Add authentication and rate limiting before exposing the app publicly.
- **Swagger UI is enabled in every environment**, including production. Disable it or protect it if the API isn't meant to be public.
- Never commit `.env`. It is already in `.gitignore` and `.dockerignore`.
- Give the app the least privilege it needs (see the IAM policy above) and prefer IAM roles over long-lived access keys.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot find module '<package>'` inside Docker after adding a dependency | `docker compose up --build -V` (recreates the container's `node_modules`) |
| `Missing required environment variables` at startup | Copy `.env.example` to `.env` and fill it in, or pass the variables with `-e` |
| Upload returns `500` and the log shows `Could not load credentials` | No AWS credentials found. Set keys in `.env`, or on EC2 attach an IAM role and set the metadata hop limit to 2 |
| Presigned-URL endpoint returns `500` for a key that doesn't exist | Add `s3:ListBucket` to the IAM policy |
| Port `3000` already in use | Change the host port in `docker-compose.yml` (e.g. `"3001:3000"`) |

## License

No open-source license has been chosen yet, so all rights are reserved.
