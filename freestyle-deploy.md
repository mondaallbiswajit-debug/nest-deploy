# Jenkins Freestyle Deployment

Shell script for the Jenkins **Execute shell** build step — builds the image, pushes it to Docker Hub, and redeploys the container on the target host.

## Script

```bash
#!/usr/bin/env bash
set -e

# 1. Docker login
echo "login to docker hub"
echo "$DOCKERHUB_PWD" | docker login -u "$DOCKERHUB_USER" --password-stdin

# 2. Image naming
IMAGE="mondaallbiswajit/nest-deploy"
TAG="${BUILD_NUMBER}"

# 3. Build and push
echo "Building image...................."
docker build -t "$IMAGE:$TAG" -t "$IMAGE:latest" .
docker push "$IMAGE:$TAG"
docker push "$IMAGE:latest"

# 4. Deploy into docker host
docker pull "$IMAGE:$TAG"
docker rm -f nest-deploy || true
docker run -d --name nest-deploy -p 5000:3000 "$IMAGE:$TAG"

echo "hit http://localhost:5000 to see this app"

# 5. Clean the workspace
echo "cleaning workspace-----------------"
rm -fr "${WORKSPACE:?}"/* || true
```

## Steps at a glance

| # | Step | What it does |
|---|------|---------------|
| 1 | Docker login | Authenticates to Docker Hub using Jenkins credentials (`DOCKERHUB_USER` / `DOCKERHUB_PWD`) |
| 2 | Image naming | Tags the image with the Docker Hub repo name and the Jenkins `BUILD_NUMBER` |
| 3 | Build & push | Builds the image and pushes both the versioned tag and `latest` |
| 4 | Deploy | Pulls the new image, removes any existing container, and runs the new one on host port `5000` |
| 5 | Clean workspace | Wipes the Jenkins workspace after the job finishes |

## Required Jenkins credentials/env vars

- `DOCKERHUB_USER` — Docker Hub username
- `DOCKERHUB_PWD` — Docker Hub password/access token
- `BUILD_NUMBER` — provided automatically by Jenkins
- `WORKSPACE` — provided automatically by Jenkins
