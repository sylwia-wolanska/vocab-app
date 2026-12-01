# ADR 0001: Hosting on AWS with Lambda, CloudFront, S3 and RDS

Date: 2026-12-01
Status: Accepted

## Context

Vocab App has to work on a phone anywhere (mobile data, abroad), not only on the
local network. At the start there is one user who studies a few times a day;
later there may be more. The AWS account (eu-north-1) is on the free plan, which
ends about April 2027, six months after the account was opened. After that the
account needs the paid plan to keep running. The backend is a FastAPI app with
PostgreSQL; the frontend is a static React build.

## Options considered

1. ECS Fargate behind an Application Load Balancer, with RDS PostgreSQL. This is
   the setup of Hedda Idiomas. The task and the load balancer run all the time,
   so the app costs money while nobody uses it.
2. Lambda running the FastAPI Docker image behind CloudFront, with RDS
   PostgreSQL, and the frontend in S3 behind the same CloudFront distribution.
   Compute is billed per request.
3. As option 2, with Aurora Serverless v2 scaling to zero instead of RDS.
   Cheaper while idle, but the first request after a pause waits about 15
   seconds for the database to resume.

App Runner was not an option: it does not accept new customers since
30 April 2026.

## Decision

Option 2:

- Frontend: an S3 bucket, served by CloudFront.
- Backend: the FastAPI app as a container image in Lambda (ARM), reached
  through CloudFront under `/api/*`.
- Database: RDS for PostgreSQL 17, `db.t4g.micro`, Single-AZ, 20 GB gp3.
- Region: eu-north-1. CloudFront serves the app from edge locations worldwide.

Frontend and API share one address, so production needs no CORS.

## Costs

AWS Pricing Calculator, paid plan prices before credits: about 14 USD per month,
169 USD per year. Almost all of it is the database (14.08 USD). Lambda,
CloudFront and S3 stay within their always-free allowances at this usage.

Estimate: https://calculator.aws/#/estimate?id=a7355fbb5310af64f827ba9a3c470cbb7f1516a2

Left out on purpose: RDS Proxy, Database Insights, Multi-AZ, Extended Support.

## Consequences

- The first request after a quiet period takes about 1 to 2 seconds longer
  (Lambda cold start).
- Lambda runs in the database's VPC to reach RDS. Calls from there to other AWS
  services need care: a NAT gateway would add a fixed monthly cost.
- With many concurrent users: add RDS Proxy, which shares database connections
  (extra monthly cost), and a larger database instance.
- The backend stays a standard FastAPI app in a Docker image, so it can move to
  ECS Fargate later without code changes.
- Before the free plan ends (about April 2027), decide whether to upgrade to the
  paid plan. Remaining credits then cover the bills until about October 2027.
