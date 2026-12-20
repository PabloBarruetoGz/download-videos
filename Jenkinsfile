// Loaded by the local Jenkins job after checkout.
def runPipeline() {
  stage('Environment Validation') {
    sh 'set -eu; node --version; npm --version; docker version; docker compose version; test -r "$DV_ENV_FILE"; ./scripts/compose.sh config --quiet'
  }
  stage('Install Dependencies') { sh 'npm ci' }
  stage('Lint and Static Analysis') { sh 'npm run lint; npm run typecheck' }
  stage('Security Analysis') {
    sh '''mkdir -p reports
npm audit --json > reports/npm-audit.json || test "$?" -eq 1
node scripts/check-audit.mjs reports/npm-audit.json'''
  }
  stage('Unit Tests') { sh 'npm test' }
  stage('Build') { sh 'npm run build' }
  stage('Package') { sh './scripts/compose.sh build' }
  try {
    stage('Deploy LOCAL') { sh './scripts/deploy-local.sh' }
    stage('Health Check') { sh './scripts/health.sh' }
    stage('Integration and Smoke Tests') { sh 'node tests/integration/api.mjs' }
    stage('E2E Tests') { sh 'npx playwright test' }
  } catch (err) {
    def deployed = sh(returnStdout: true, script: 'cat "$DV_STATE_DIR/current" 2>/dev/null || true').trim()
    if (env.DV_PRIOR_VERSION && env.DV_PRIOR_VERSION != env.DV_VERSION && deployed == env.DV_VERSION) {
      stage('Rollback LOCAL') { sh './scripts/rollback-local.sh' }
    } else if (!env.DV_PRIOR_VERSION) {
      stage('Stop unverified LOCAL') { sh './scripts/compose.sh stop' }
    }
    throw err
  }
  if (params.PROMOTE_PREPROD && readFile('config/environments/preprod/settings.properties').readLines().contains('enabled=true')) {
    stage('Approve PREPROD') { input message: "¿Desplegar ${env.DV_VERSION} en PREPROD local?" }
    withCredentials([file(credentialsId: 'download-videos-preprod-env', variable: 'DV_PROMOTION_ENV_FILE')]) {
      withEnv(['DV_TARGET_ENV=preprod', 'DV_PROMOTION_APPROVAL=preprod']) {
        stage('Deploy PREPROD') { sh './scripts/promote.sh' }
        stage('Certify PREPROD') {
          sh 'DV_URL=http://host.docker.internal:4140 node tests/integration/api.mjs; DV_URL=http://host.docker.internal:4140 npx playwright test'
          input message: "¿Certificar ${env.DV_VERSION} tras las pruebas de PREPROD?"
          sh 'printf "%s\n" "$DV_VERSION" > "$DV_STATE_DIR/preprod-certified"'
        }
      }
    }
  }
  if (params.PROMOTE_PROD && readFile('config/environments/prod/settings.properties').readLines().contains('enabled=true')) {
    if (params.USE_LOCAL_WORKTREE) error('PROD requiere una versión certificada de Git.')
    stage('Approve PROD') { input message: "¿Autorizar ${env.DV_VERSION} en PROD local?" }
    withCredentials([file(credentialsId: 'download-videos-prod-env', variable: 'DV_PROMOTION_ENV_FILE')]) {
      withEnv(['DV_TARGET_ENV=prod', 'DV_PROMOTION_APPROVAL=prod', 'DV_LOCAL_WORKTREE=false']) {
        stage('Deploy PROD') { sh './scripts/promote.sh' }
      }
    }
  }
}
return this
