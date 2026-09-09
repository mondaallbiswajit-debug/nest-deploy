pipeline {
    agent any
    environment {
        IMAGE="docker.io/mondaallbiswajit/nest-deploy"
        TAG="${BUILD_NUMBER}"
    }
    stages {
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


                // store the artifact

                sh '''
                 cat > build-info-$BUILD_NUMBER.txt <<EOF
                 BUILD: $BUILD_NUMBER
                 IMAGE: $IMAGE:$TAG
                 COMMIT: ${GIT_COMMIT}
                 BRANCH: $GIT_BRANCH
                 TIME:$(date -u +"%Y-%m-%dT%H:%M:%SZ")
                 BUILD_URL:$BUILD_URL
                 EOF
                '''

                archiveArtifacts artifacts: "build-info-${BUILD_NUMBER}.txt", followSymlinks: false
            }
        }
        stage ('test') {
            steps {
                echo "now test the application"
                sh 'sleep 2; echo "hit http://localhost:5000 to see this app"'
            }
        }

        stage ('clean_workspace') {
            steps{
                cleanWs()
            }
        }
    }

    post{
        success {
            echo "Build ${env.BUILD_NUMBER} success"
        }
        failure {
            echo "Build ${env.BUILD_NUMBER} failed"
        }
        always {echo "Build ${env.BUILD_NUMBER} FINISHED"}
    }
}