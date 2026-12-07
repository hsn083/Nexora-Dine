/** @type {import('next').NextConfig} */
const path = require('node:path')
const os = require('node:os')
const crypto = require('node:crypto')
const fs = require('node:fs')
const projectDir = process.cwd()
const useWindowsLocalBuildDir = process.platform === 'win32' && process.env.VERCEL !== '1'

let localBuildDir
if (useWindowsLocalBuildDir) {
  const localDataDir = process.env.LOCALAPPDATA || os.tmpdir()
  const projectId = crypto.createHash('sha256').update(projectDir.toLowerCase()).digest('hex').slice(0, 12)
  localBuildDir = path.join(localDataDir, 'NexoraDine', projectId, '.next')
  const localProjectDir = path.dirname(localBuildDir)
  const localNodeModules = path.join(localProjectDir, 'node_modules')

  fs.mkdirSync(localProjectDir, { recursive: true })
  try {
    const linkedModules = fs.realpathSync(localNodeModules)
    const projectModules = fs.realpathSync(path.join(projectDir, 'node_modules'))
    if (linkedModules.toLowerCase() !== projectModules.toLowerCase()) {
      throw new Error(`Unexpected dependency directory at ${localNodeModules}`)
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    fs.symlinkSync(path.join(projectDir, 'node_modules'), localNodeModules, 'junction')
  }
}

const nextConfig = {
  ...(useWindowsLocalBuildDir
    ? {
        // Keep local Windows build files out of OneDrive, which can turn them into unreadable placeholders.
        distDir: path.relative(projectDir, localBuildDir),
      }
    : {}),
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
}

module.exports = nextConfig