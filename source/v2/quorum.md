# `unit` — Verified Specification Reference

- **IR Format**: `entaxis-ir/1`
- **Source Digest**: `sha256:1a0f5e1bb1973d78f2668f73cce36fa57c61097aad192a853865a125872029a3`
- **Systems**: 1 | **Pure Kernels**: 1

## Architecture Diagram

```mermaid
flowchart LR
  consensus_quorumcluster["consensus_QuorumCluster"]
```

## System `consensus_QuorumCluster`

### Bounded State

| Field | Type & Capacity Bound | Scope |
|---|---|---|
| `nodes` | `Int64` | `local` |
| `healthy` | `Int64` | `local` |
| `term` | `Int64` | `local` |
| `committed` | `Int64` | `local` |
| `has_leader` | `Bool` | `local` |

### Verified Invariants & Contract Guarantees

- `invariant_0`
- `invariant_1`
- `invariant_2`
- `invariant_3`

### Operations

| Operation | Parameters | Refusal Codes | Emitted Events |
|---|---|---|---|
| `partition` | `down: Int64` | `invalid-partition` | `—` |
| `heal` | `up: Int64` | `invalid-heal` | `—` |
| `electLeader` | `()` | `no-quorum, term-limit` | `—` |
| `commitEntry` | `()` | `log-full, no-leader-quorum` | `—` |

## Pure ComputeKernels

- `fn consensus_hasQuorum(healthy: Int64, nodes: Int64) -> Bool`
