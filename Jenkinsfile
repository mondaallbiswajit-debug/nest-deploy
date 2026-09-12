pipeline {
    agent any
    environment {
        IMAGE="docker.io/mondaallbiswajit/nest-deploy"
        TAG="${BUILD_NUMBER}"
        EC2_HOST="ec2-15-207-16-107.ap-south-1.compute.amazonaws.com"
        EC2_USER="ubuntu"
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
                echo "deploy the application to EC2 (${EC2_HOST})"
                withCredentials([sshUserPrivateKey(credentialsId: 'ec2-ssh-key', keyFileVariable: 'SSH_KEY')]) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" "$EC2_USER@$EC2_HOST" bash -s <<EOF
docker pull $IMAGE:$TAG
docker rm -f nest-deploy || true
docker run -d --name nest-deploy -p 5000:3000 $IMAGE:$TAG
EOF
                    '''
                }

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
                sh 'sleep 2; echo "hit http://$EC2_HOST:5000 to see this app"'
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