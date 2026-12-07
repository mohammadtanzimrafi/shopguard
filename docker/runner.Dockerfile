# syntax=docker/dockerfile:1
# ShopGuard test runner: the official Playwright image (browsers and OS libraries matching @playwright/test),
# the repository and its locked dependencies. Same image is used for visual baselines (snapshots.yml).
#
#   docker build -f docker/runner.Dockerfile -t shopguard-runner .
#   docker run --rm --network sg-net -e SG_BASE_URL=http://sut:3000 -e SG_ADMIN_PASSWORD shopguard-runner
#
# Keep the tag in step with @playwright/test and docker/images.json (Renovate updates all three).
FROM mcr.microsoft.com/playwright:v1.65.2-noble@sha256:d25b33f3d4d72b7cdc149823ebe8ced8df5d9cd2ceb543cfc92e1bfac071d2e5

ENV CI=true \
    HUSKY=0 \
    SG_PROFILE=ci \
    SG_HEAVY_TOOL_HOSTS=localhost,127.0.0.1,sut

WORKDIR /shopguard
RUN chown pwuser:pwuser /shopguard
USER pwuser

COPY --chown=pwuser:pwuser . .
RUN npm ci --no-audit --no-fund

CMD ["npm", "run", "test:smoke"]
