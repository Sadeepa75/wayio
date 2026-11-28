// Jenkins pipeline for Waylo (React + Vite)
// Runs on a Windows Jenkins machine that has Node.js installed.
// Needs these Jenkins plugins: Pipeline, Git, Credentials Binding

pipeline {
  agent any

  environment {
    PNPM = 'npx --yes pnpm@10.34.3'

    // Folder that IIS serves the live app from
    DEPLOY_DIR = 'C:\\waylo\\site'

    // Supabase settings are baked into the build by Vite.
    // Create these two "Secret text" credentials in Jenkins first.
    VITE_SUPABASE_URL      = credentials('waylo-supabase-url')
    VITE_SUPABASE_ANON_KEY = credentials('waylo-supabase-anon-key')
  }

  // Check GitHub about every 5 minutes and build only if there are new commits
  // (Jenkins runs on localhost, so GitHub webhooks can't reach it)
  triggers {
    pollSCM('H/5 * * * *')
  }

  options {
    timeout(time: 20, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20'))
    disableConcurrentBuilds()
  }

  stages {
    stage('Check tools') {
      steps {
        bat 'node -v'
      }
    }

    stage('Install') {
      steps {
        bat '%PNPM% install --frozen-lockfile'
      }
    }

    stage('Type check') {
      steps {
        bat 'npx tsc --noEmit -p .'
      }
    }

    stage('Build') {
      steps {
        bat '%PNPM% build'
      }
    }

    stage('Archive') {
      steps {
        archiveArtifacts artifacts: 'dist/**', fingerprint: true
      }
    }

    stage('Deploy') {
      // Only deploy from the main branch
      when {
        expression { (env.BRANCH_NAME ?: env.GIT_BRANCH ?: '').endsWith('main') }
      }
      steps {
        // Mirror dist/ into the folder IIS serves.
        // Robocopy exit codes 0-7 mean success; 8 or higher means it failed.
        bat '''
          robocopy dist "%DEPLOY_DIR%" /MIR /NFL /NDL /NP
          if %ERRORLEVEL% GEQ 8 exit /b %ERRORLEVEL%
          exit /b 0
        '''
        echo "Deployed to ${env.DEPLOY_DIR}. Open http://localhost:8081"
      }
    }
  }

  post {
    success { echo 'Build succeeded.' }
    failure { echo 'Build failed. Open "Console Output" to see why.' }
  }
}
