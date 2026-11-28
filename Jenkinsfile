// Jenkins pipeline for Waylo (React + Vite)
// Runs on a Windows Jenkins machine that has Node.js installed.
// Needs these Jenkins plugins: Pipeline, Git, Credentials Binding

pipeline {
  agent any

  environment {
    PNPM = 'npx --yes pnpm@10.34.3'

    // Supabase settings are baked into the build by Vite.
    // Create these two "Secret text" credentials in Jenkins first.
    VITE_SUPABASE_URL      = credentials('waylo-supabase-url')
    VITE_SUPABASE_ANON_KEY = credentials('waylo-supabase-anon-key')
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
        echo 'TODO: add deploy commands here (e.g. upload dist/ to your server or hosting).'
      }
    }
  }

  post {
    success { echo 'Build succeeded.' }
    failure { echo 'Build failed. Open "Console Output" to see why.' }
  }
}
