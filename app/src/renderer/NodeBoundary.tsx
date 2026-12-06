import { Component, type ErrorInfo, type ReactNode } from 'react';
import type { SceneNode } from '../contracts/scene';
import { FallbackNode } from './FallbackNode';

interface NodeBoundaryProps { node: SceneNode; children: ReactNode }
interface NodeBoundaryState { error: Error | null }

// "Unknown never crashes" (CLAUDE.md rule 8) for the one case validation cannot see: a node whose props are valid and
// whose component still throws while rendering. The failure stays in that node's own card; the rest of the scene and
// the shell carry on.
export class NodeBoundary extends Component<NodeBoundaryProps, NodeBoundaryState> {
  override state: NodeBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): NodeBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Scene node "${this.props.node.id}" (${this.props.node.type}) threw while rendering.`, error, info.componentStack);
  }

  // A rebuilt scene hands over a new node object: give it a fresh try.
  override componentDidUpdate(previous: NodeBoundaryProps) {
    if (this.state.error && previous.node !== this.props.node) this.setState({ error: null });
  }

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <FallbackNode reason="render-error" detail={`"${this.props.node.type}" failed to render — ${error.message}`} />;
  }
}
