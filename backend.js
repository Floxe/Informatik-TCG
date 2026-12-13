// Firebase Realtime Database Adapter
(function (global) {
    const firebaseConfig = {
        apiKey: "AIzaSyCyHK3ffOccGryw03jQphYXMpP3tC6Xgpk",
        authDomain: "informatik-tcg.firebaseapp.com",
        projectId: "informatik-tcg",
        databaseURL: "https://informatik-tcg-default-rtdb.europe-west1.firebasedatabase.app",
        storageBucket: "informatik-tcg.firebasestorage.app",
        messagingSenderId: "212430356994",
        appId: "1:212430356994:web:9a3947fbe34701bfbcdd1b",
        measurementId: "G-J8YP14HRVM"
    };

    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    const db = firebase.database();

    function subscribeRef(path, callback) {
        const ref = db.ref(path);
        const handler = snap => callback(snap);
        ref.on("value", handler);
        return () => ref.off("value", handler);
    }

    const TCGBackend = {
        // --- GameState ---
        watchGameState(callback) {
            return subscribeRef("gameState", callback);
        },
        setGameState(stateObj) {
            return db.ref("gameState").set(stateObj);
        },
        updateGameState(partialObj) {
            return db.ref("gameState").update(partialObj);
        },

        // --- User, Deck & Private Notizen ---
        watchUser(uid, callback) {
            return subscribeRef("users/" + uid, callback);
        },
        initUser(uid, userData) {
            return db.ref("users/" + uid).set(userData);
        },
        updateUser(uid, partialObj) {
            return db.ref("users/" + uid).update(partialObj);
        },
        setUserDeck(uid, deck) {
            return db.ref(`users/${uid}/deck`).set(deck);
        },
        setUserName(uid, name) {
            return db.ref(`users/${uid}/name`).set(name);
        },
        saveUserCardNote(uid, cardKey, noteObj) {
            const ref = db.ref(`users/${uid}/notes/${cardKey}`);
            if (!noteObj) {
                return ref.remove();
            }
            return ref.set(noteObj);
        },

        // --- Geräte-Transfer ---
        createDeviceTransfer(pin, data) {
            return db.ref("deviceTransfers/" + pin).set(data);
        },
        watchDeviceTransfer(pin, callback) {
            return subscribeRef("deviceTransfers/" + pin, callback);
        },
        getDeviceTransferOnce(pin) {
            return db.ref("deviceTransfers/" + pin).once("value");
        },
        updateDeviceTransfer(pin, partialObj) {
            return db.ref("deviceTransfers/" + pin).update(partialObj);
        },
        removeDeviceTransfer(pin) {
            return db.ref("deviceTransfers/" + pin).remove();
        },

        // --- Räume & Teams ---
        getRoomOnce(pin) {
            return db.ref("rooms/" + pin).once("value");
        },
        getRoomSessionIdOnce(pin) {
            return db.ref(`rooms/${pin}/info/sessionId`).once("value");
        },
        setRoomInfo(pin, infoObj) {
            return db.ref(`rooms/${pin}/info`).set(infoObj);
        },
        setRoomMembers(pin, membersObj) {
            return db.ref(`rooms/${pin}/members`).set(membersObj);
        },
        setRoomMember(pin, uid, memberObj) {
            return db.ref(`rooms/${pin}/members/${uid}`).set(memberObj);
        },
        updateRoomMember(pin, uid, partialObj) {
            return db.ref(`rooms/${pin}/members/${uid}`).update(partialObj);
        },
        removeRoomMember(pin, uid) {
            return db.ref(`rooms/${pin}/members/${uid}`).remove();
        },
        watchRoomMembers(pin, callback) {
            return subscribeRef(`rooms/${pin}/members`, callback);
        },
        getRoomMembersOnce(pin) {
            return db.ref(`rooms/${pin}/members`).once("value");
        },
        setRoomSubmittedRound(pin, roundId, sessionId) {
            return db.ref(`rooms/${pin}/submittedRounds/${roundId}`).set(sessionId);
        },
        watchRoomSubmittedRound(pin, roundId, callback) {
            return subscribeRef(`rooms/${pin}/submittedRounds/${roundId}`, callback);
        },
        getRoomSubmittedRoundOnce(pin, roundId) {
            return db.ref(`rooms/${pin}/submittedRounds/${roundId}`).once("value");
        },

        // --- Kartentausch (1-zu-1) ---
        createTrade(pin, tradeObj) {
            return db.ref("trades/" + pin).set(tradeObj);
        },
        getTradeOnce(pin) {
            return db.ref("trades/" + pin).once("value");
        },
        watchTrade(pin, callback) {
            return subscribeRef("trades/" + pin, callback);
        },
        updateTrade(pin, partialObj) {
            return db.ref("trades/" + pin).update(partialObj);
        },
        removeTrade(pin) {
            return db.ref("trades/" + pin).remove();
        },

        // --- Leaderboard, Runden-Ergebnisse & SemesterScores ---
        submitSolution(roundId, roomPin, payload) {
            return db.ref(`leaderboard/${roundId}/${roomPin}`).set(payload);
        },
        watchRoundLeaderboard(roundId, callback) {
            return subscribeRef("leaderboard/" + roundId, callback);
        },
        clearRoundLeaderboard(roundId) {
            return db.ref("leaderboard/" + roundId).once("value").then(snap => {
                const promises = [];
                if (snap.exists()) {
                    snap.forEach(child => {
                        promises.push(db.ref(`leaderboard/${roundId}/${child.key}`).remove());
                    });
                }
                return Promise.all(promises);
            });
        },
        saveRoundResult(roundId, teamPin, resultObj) {
            return db.ref(`roundResults/${roundId}/${teamPin}`).set(resultObj);
        },
        watchRoundResult(roundId, teamPin, callback) {
            return subscribeRef(`roundResults/${roundId}/${teamPin}`, callback);
        },
        getRoundResultOnce(roundId, teamPin) {
            return db.ref(`roundResults/${roundId}/${teamPin}`).once("value");
        },
        watchSemesterScores(callback) {
            return subscribeRef("semesterScores", callback);
        },
        addSemesterScoreTransaction(teamPin, safeSubKey, sessionId, teamName, pointsEarned) {
            return db.ref("semesterScores/" + teamPin).transaction(existing => {
                const current = existing || {
                    teamName: teamName,
                    totalPoints: 0,
                    roundsPlayed: 0,
                    countedSubmissions: {}
                };
                const counted = current.countedSubmissions || {};
                if (counted[safeSubKey] || (sessionId && current.lastSessionAdded === sessionId)) {
                    return;
                }
                counted[safeSubKey] = true;
                return {
                    teamName: teamName,
                    totalPoints: (Number(current.totalPoints) || 0) + pointsEarned,
                    roundsPlayed: (Number(current.roundsPlayed) || 0) + 1,
                    lastSessionAdded: sessionId,
                    countedSubmissions: counted
                };
            });
        },

        // Empirische Runden-Zeitanalysen
        saveRoundAnalytics(sessionId, analyticsObj) {
            return db.ref("roundAnalytics/" + sessionId).set(analyticsObj);
        },
        watchRoundAnalytics(callback) {
            return subscribeRef("roundAnalytics", callback);
        },

        //  Admin & DSGVO-Datenminimierung 
        verifyAdminSecretOnce(pass) {
            return db.ref("admin_secrets/" + pass).once("value");
        },
        saveAdminRounds(pass, roundsObj) {
            return db.ref(`admin_secrets/${pass}/rounds`).set(roundsObj);
        },
        cleanupTemporarySessionData() {
            return Promise.all([
                db.ref("rooms").remove(),
                db.ref("trades").remove(),
                db.ref("deviceTransfers").remove()
            ]);
        }
    };

    global.TCGBackend = TCGBackend;
})(window);