// In a film's folder: node ../../engine/build.mjs <desk|phone>   (LAYER=picture|captions|music|sfx for one layer alone)
import { pathToFileURL } from 'node:url'
import { finish } from './kit.mjs'

finish(await import(pathToFileURL(`${process.cwd()}/scenes.mjs`))) // the film adds its scenes when it loads
