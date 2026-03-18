#[test_only]
module clearbox::clearbox_tests;

use std::string;
use clearbox::clearbox;

#[test]
fun create_and_update_competition() {
    let mut ctx = tx_context::dummy();
    clearbox::create_competition(
        string::utf8(b"Test Hackathon"),
        x"abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234",
        string::utf8(b"gemini-2.5-flash"),
        x"0000000000000000000000000000000000000000000000000000000000000000",
        &mut ctx,
    );
}
