import { mkdirSync, writeFileSync } from 'node:fs';
import { declareClassPlugin, PluginKind } from '@stryker-mutator/api/plugin';
import { calculateMutationTestMetrics } from 'mutation-testing-metrics';

class ViteGlob {
  shouldIgnore(path) {
    if (!path.isCallExpression()) return;
    const { callee } = path.node;
    if (
      callee.type === 'MemberExpression' &&
      callee.object.type === 'MetaProperty' &&
      callee.object.meta.name === 'import' &&
      callee.object.property.name === 'meta' &&
      callee.property.name === 'glob'
    ) {
      return 'Vite requires literal import.meta.glob arguments at compile time';
    }
  }
}

class Metrics {
  onMutationTestReportReady(report) {
    const { systemUnderTestMetrics } = calculateMutationTestMetrics(report);
    mkdirSync('reports/mutation', { recursive: true });
    writeFileSync('reports/mutation/metrics.json', JSON.stringify(systemUnderTestMetrics.metrics));
  }
}

export const strykerPlugins = [
  declareClassPlugin(PluginKind.Ignore, 'vite-glob', ViteGlob),
  declareClassPlugin(PluginKind.Reporter, 'metrics', Metrics),
];
