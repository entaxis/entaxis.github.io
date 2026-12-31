// Generated deterministically by entaxis-project (TypeScript models & interfaces)
// Module: `unit` | Source Digest: `sha256:1a0f5e1bb1973d78f2668f73cce36fa57c61097aad192a853865a125872029a3`

export interface ConsensusQuorumClusterParams {
}

export interface ConsensusQuorumClusterState {
  readonly nodes: number;
  readonly healthy: number;
  readonly term: number;
  readonly committed: number;
  readonly has_leader: boolean;
}

export type ConsensusQuorumClusterRefusal = "invalid-heal" | "invalid-partition" | "log-full" | "no-leader-quorum" | "no-quorum" | "term-limit";

export type ConsensusQuorumClusterStepOutcome =
  | { readonly status: "committed"; readonly nextState: ConsensusQuorumClusterState }
  | { readonly status: "refused"; readonly code: ConsensusQuorumClusterRefusal }
  | { readonly status: "invariant_violated"; readonly invariant: string };

export interface ConsensusQuorumClusterService {
  partition(down: number): ConsensusQuorumClusterStepOutcome;
  heal(up: number): ConsensusQuorumClusterStepOutcome;
  electLeader(): ConsensusQuorumClusterStepOutcome;
  commitEntry(): ConsensusQuorumClusterStepOutcome;
}
