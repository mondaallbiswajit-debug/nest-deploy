pipeline {
    agent any
    environment {
        IMAGE="docker.io/mondaallbiswajit/nest-deploy"
        TAG="${BUILD_NUMBER}"
    }
    stages {
        stage ('checkout') {
            steps {
                echo "checking out from private repo"
                git branch: 'main', credentialsId: 'github-identity', poll: false, url: 'https://github.com/mondaallbiswajit-debug/nest-deploy.git'
            }
        }
        stage ('build') {
            steps {
                echo "this is build steps!"
                sh 'docker build -t "$IMAGE:$TAG" -t "$IMAGE:latest" .'
            }
        }
        stage ('push') {
            steps {
                echo "push the image to dockerhub"
                withCredentials([usernamePassword(credentialsId: 'dockerhub-identity', passwordVariable: 'DOCKERHUB_PWD', usernameVariable: 'DOCKERHUB_USER')]) {
                    sh 'echo "$DOCKERHUB_PWD" | docker login -u "$DOCKERHUB_USER" --password-stdin'
                    sh 'docker push "$IMAGE:$TAG"'
                    sh 'docker push "$IMAGE:latest"'
                }
                
            }
        }
        stage ('deploy') {
            steps {
                echo "deploy the application"
                sh 'docker pull "$IMAGE:$TAG"'
                sh 'docker rm -f nest-deploy || true'
                sh 'docker run -d --name nest-deploy -p 5000:3000 "$IMAGE:$TAG"'
            }
        }
        stage ('test') {
            steps {
                echo "now test the application"
                sh 'sleep 2; echo "hit http://localhost:5000 to see this app"'
            }
        }
    }
}