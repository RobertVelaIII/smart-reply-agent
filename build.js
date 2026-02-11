const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const baseConfig = {
    bundle: true,
    platform: 'browser',
    format: 'esm',
    loader: { '.js': 'jsx' },
    sourcemap: true,
    external: [
        'electron',
        // Node.js built-in modules
        'fs', 'path', 'os', 'crypto', 'util', 'child_process', 'http', 'https', 'stream', 'url', 'assert',
        'node:fs', 'node:path', 'node:os', 'node:crypto', 'node:util', 'node:child_process', 
        'node:http', 'node:https', 'node:stream', 'node:url', 'node:assert', 'node:events',
        // Additional modules that should not be bundled
        'better-sqlite3', 'keytar', 'sharp', 'electron-store', 'electron-liquid-glass'
    ],
    define: {
        'process.env.NODE_ENV': `"${process.env.NODE_ENV || 'development'}"`,
    },
};

const entryPoints = [
    { in: 'src/ui/app/HeaderController.js', out: 'public/build/header' },
    { in: 'src/ui/app/PickleGlassApp.js', out: 'public/build/content' },
];

async function copyPlatformIcons() {
    try {
        const platformIcons = ['discord.png', 'gmail.png', 'slack.png', 'wechat.png'];
        const sourceDir = 'public/assets';
        const targetDir = 'public/build';
        
        for (const icon of platformIcons) {
            const sourcePath = path.join(sourceDir, icon);
            const targetPath = path.join(targetDir, icon);
            
            if (fs.existsSync(sourcePath)) {
                fs.copyFileSync(sourcePath, targetPath);
                console.log(`✅ Copied ${icon} to build directory`);
            } else {
                console.warn(`⚠️  Platform icon not found: ${sourcePath}`);
            }
        }
    } catch (error) {
        console.error('Failed to copy platform icons:', error);
    }
}

async function build() {
    try {
        console.log('Building renderer process code...');
        await Promise.all(entryPoints.map(point => esbuild.build({
            ...baseConfig,
            entryPoints: [point.in],
            outfile: `${point.out}.js`,
        })));
        
        console.log('Copying platform icons...');
        await copyPlatformIcons();
        
        console.log('✅ Renderer builds successful!');
    } catch (e) {
        console.error('Renderer build failed:', e);
        process.exit(1);
    }
}

async function watch() {
    try {
        const contexts = await Promise.all(entryPoints.map(point => esbuild.context({
            ...baseConfig,
            entryPoints: [point.in],
            outfile: `${point.out}.js`,
        })));
        
        console.log('Watching for changes...');
        await Promise.all(contexts.map(context => context.watch()));

    } catch (e) {
        console.error('Watch mode failed:', e);
        process.exit(1);
    }
}

if (process.argv.includes('--watch')) {
    watch();
} else {
    build();
} 