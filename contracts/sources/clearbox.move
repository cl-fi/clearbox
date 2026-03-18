module clearbox::clearbox;

use std::string::String;
use sui::ed25519;
use sui::event;

// === Constants ===

const STATUS_CREATED: u8 = 0;
const STATUS_JUDGING: u8 = 1;
const STATUS_COMPLETED: u8 = 2;

#[error]
const EInvalidSignature: vector<u8> = b"Ed25519 signature verification failed";
#[error]
const ENotCreator: vector<u8> = b"Only the competition creator can perform this action";
#[error]
const EInvalidStatus: vector<u8> = b"Invalid status transition";

// === Structs ===

public struct Score has copy, drop, store {
    criterion: String,
    score: u64,
    comment: String,
}

public struct Competition has key {
    id: UID,
    name: String,
    prompt_hash: vector<u8>,
    model: String,
    enclave_pubkey: vector<u8>,
    status: u8,
    creator: address,
}

public struct Submission has key {
    id: UID,
    competition_id: ID,
    repo_url: String,
    scores: vector<Score>,
    overall_score: u64,
    signed_payload: vector<u8>,
    signature: vector<u8>,
}

// === Events ===

public struct CompetitionCreated has copy, drop {
    competition_id: ID,
    name: String,
    creator: address,
}

public struct ResultSubmitted has copy, drop {
    competition_id: ID,
    submission_id: ID,
    repo_url: String,
    overall_score: u64,
}

// === Public Functions ===

public fun create_competition(
    name: String,
    prompt_hash: vector<u8>,
    model: String,
    enclave_pubkey: vector<u8>,
    ctx: &mut TxContext,
) {
    let competition = Competition {
        id: object::new(ctx),
        name,
        prompt_hash,
        model,
        enclave_pubkey,
        status: STATUS_CREATED,
        creator: ctx.sender(),
    };
    let competition_id = object::id(&competition);
    event::emit(CompetitionCreated {
        competition_id,
        name: competition.name,
        creator: competition.creator,
    });
    transfer::share_object(competition);
}

public fun submit_result(
    competition: &Competition,
    repo_url: String,
    criteria: vector<String>,
    scores: vector<u64>,
    comments: vector<String>,
    overall_score: u64,
    signed_payload: vector<u8>,
    signature: vector<u8>,
    ctx: &mut TxContext,
) {
    // Verify Ed25519 signature
    assert!(
        ed25519::ed25519_verify(&signature, &competition.enclave_pubkey, &signed_payload),
        EInvalidSignature,
    );

    // Build Score vector from parallel arrays
    let len = criteria.length();
    let mut score_vec = vector[];
    let mut i = 0;
    while (i < len) {
        score_vec.push_back(Score {
            criterion: criteria[i],
            score: scores[i],
            comment: comments[i],
        });
        i = i + 1;
    };

    let submission = Submission {
        id: object::new(ctx),
        competition_id: object::id(competition),
        repo_url,
        scores: score_vec,
        overall_score,
        signed_payload,
        signature,
    };
    let submission_id = object::id(&submission);
    event::emit(ResultSubmitted {
        competition_id: object::id(competition),
        submission_id,
        repo_url: submission.repo_url,
        overall_score,
    });
    transfer::share_object(submission);
}

public fun update_status(
    competition: &mut Competition,
    new_status: u8,
    ctx: &TxContext,
) {
    assert!(ctx.sender() == competition.creator, ENotCreator);
    assert!(new_status > competition.status && new_status <= STATUS_COMPLETED, EInvalidStatus);
    competition.status = new_status;
}

// === Getters ===

public fun name(competition: &Competition): String { competition.name }
public fun prompt_hash(competition: &Competition): vector<u8> { competition.prompt_hash }
public fun model(competition: &Competition): String { competition.model }
public fun enclave_pubkey(competition: &Competition): vector<u8> { competition.enclave_pubkey }
public fun status(competition: &Competition): u8 { competition.status }
public fun creator(competition: &Competition): address { competition.creator }
