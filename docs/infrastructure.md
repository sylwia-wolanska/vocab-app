# Infrastructure

The app runs on AWS in eu-north-1 (Stockholm), in an AWS account used only for this project. The account ID is left out of this repo on purpose. Commands look it up with `aws sts get-caller-identity`

## Overview

CloudFront is the only public entry point. Requests to `/api/*` go to the Lambda function and everything else comes from the S3 bucket with the frontend build

```
browser → CloudFront ─ /api/* → Lambda function URL → FastAPI → RDS PostgreSQL
                     └ /*     → S3 bucket with the frontend
```

The app runs at https://d2zyrvqm6vtrn5.cloudfront.net

## Resources

| Resource | Name | Notes |
|---|---|---|
| CloudFront distribution | E12PV1AXD2RS7L | default behavior goes to S3, `/api/*` goes to Lambda with caching disabled |
| CloudFront function | vocab-spa-rewrite | viewer request on the default behavior, serves `index.html` for app routes like `/courses/1` |
| S3 bucket | vocab-app-frontend-(account ID) | private, CloudFront reads it through an origin access control |
| Lambda function | vocab-api | container image, arm64, 512 MB, 30 s timeout, runs in the default VPC |
| ECR repository | vocab-backend | immutable tags with the short commit hash, keeps the last 10 images |
| RDS database | vocab-db | PostgreSQL 17, db.t4g.micro, private, encrypted, 1 day of backups, deletion protection on |
| ECS | cluster vocab, task definition vocab-migrate | one-off Fargate task that runs `alembic upgrade head` |
| SSM parameters | /vocab/prod/database-url, /vocab/prod/secret-key, /vocab/prod/origin-secret | SecureString |
| Security groups | vocab-lambda-sg, vocab-db-sg | the database only accepts port 5432 from vocab-lambda-sg |
| IAM roles | vocab-api-lambda-role, vocab-ecs-execution-role | the ECS role can read /vocab/prod/* |
| Deploy role | vocab-github-deploy | used by the Deploy workflow through OIDC, only from the production environment |
| Log groups | /aws/lambda/vocab-api, /ecs/vocab-migrate | |
| Budget | vocab-app-monthly | email at 85% and 100% of 20 USD |

## How the API is protected

The function URL uses auth type NONE. CloudFront adds a secret `X-Origin-Verify` header to every request it sends to Lambda and the API answers 403 without it. Only `/api/v1/health` is open, because the Lambda Web Adapter calls it before Lambda sends any traffic

Lambda OAC was the first idea. It replaces the Authorization header with its own signature and needs a hash of every request body, so bearer tokens and Excel uploads would not work

## Secrets

Secrets live in SSM Parameter Store and never in the repo. Lambda gets them as environment variables that are copied from SSM when they change. This is simpler than reading SSM on startup, but anyone who can open the Lambda configuration can see them

To rotate the origin secret, put a new value in SSM, update the Lambda variable and then the header on the CloudFront origin. Requests fail between the last two steps, so do them one right after the other

## Login length

On the live app a login lasts 7 days, set with `ACCESS_TOKEN_EXPIRE_MINUTES=10080` on the Lambda function. Locally it stays 60 minutes. A stolen token works until it expires, so refresh tokens would be the better solution later

## Deploying

Every merge to main deploys by itself. When CI passes, the Deploy workflow signs in to AWS with OIDC through the production environment, builds the image, runs the migrations, switches Lambda and uploads the frontend. To deploy main again without a new commit, open Actions, choose Deploy and click Run workflow

Only jobs in the production environment can use the deploy role, and that environment only accepts main. The trust policy checks the immutable sub claim, which contains the numeric IDs of the owner and the repo, so a renamed or recreated repo can't use it

The commands below are the same steps by hand, for when GitHub Actions is down. Run them with `AWS_PROFILE=vocab`, starting in `backend/`

```bash
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
REPO=${ACCOUNT}.dkr.ecr.eu-north-1.amazonaws.com/vocab-backend
TAG=$(git rev-parse --short HEAD)
aws ecr get-login-password --region eu-north-1 | docker login --username AWS --password-stdin ${ACCOUNT}.dkr.ecr.eu-north-1.amazonaws.com
docker build --platform linux/arm64 --provenance=false -t ${REPO}:${TAG} .
docker push ${REPO}:${TAG}
```

If the release has a new migration, register a new vocab-migrate revision with the new image and run it before updating Lambda

```bash
SUBNETS=$(aws ec2 describe-subnets --filters Name=default-for-az,Values=true --region eu-north-1 --query 'Subnets[].SubnetId' --output text | tr '\t' ',')
SG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=vocab-lambda-sg --region eu-north-1 --query 'SecurityGroups[0].GroupId' --output text)
aws ecs run-task --cluster vocab --task-definition vocab-migrate --launch-type FARGATE --network-configuration "awsvpcConfiguration={subnets=[${SUBNETS}],securityGroups=[${SG}],assignPublicIp=ENABLED}" --region eu-north-1
```

Then switch Lambda to the new image

```bash
aws lambda update-function-code --function-name vocab-api --image-uri ${REPO}:${TAG} --region eu-north-1
aws lambda wait function-updated --function-name vocab-api --region eu-north-1
```

The frontend is built in `frontend/` and copied to the bucket. Files in `assets/` have a hash in their name and are cached for a year. Everything else (`index.html`, icons, the manifest) keeps its name, so it is sent with `no-cache` and a new build shows up right away

```bash
npm run build
aws s3 sync dist/assets s3://vocab-app-frontend-${ACCOUNT}/assets --cache-control "public,max-age=31536000,immutable"
aws s3 sync dist s3://vocab-app-frontend-${ACCOUNT} --exclude "assets/*" --cache-control "no-cache"
```

## Costs

The estimate is about 14 USD a month and most of it is RDS. Lambda, S3 and CloudFront cost cents at this traffic

RDS is billed while it runs, even when nobody uses the app. It can be stopped for up to 7 days and then AWS starts it again. Storage and backups are still billed while it is stopped

```bash
aws rds stop-db-instance --db-instance-identifier vocab-db --region eu-north-1
aws rds start-db-instance --db-instance-identifier vocab-db --region eu-north-1
```

## Before real production use

- Backups are kept for 1 day because the free plan doesn't allow more. On a paid plan this should be at least 7
- The database runs in one availability zone
- There is no custom domain and no own certificate
- The budget email is the only alert
