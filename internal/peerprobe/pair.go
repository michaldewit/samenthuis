package peerprobe

import (
	"bytes"
	"crypto/ed25519"
	"database/sql"
	"encoding/json"
	"errors"
	"time"
)

var errPair = errors.New("invalid, expired or used invitation")

type Identity struct {
	Device, Member string
	Key            ed25519.PublicKey
}

type Invite struct {
	House, Nonce string
	Host         Identity
	Expires      int64
}

type Claim struct {
	Invite Invite
	Peer   Identity
	Proof  []byte
}
type Grant struct {
	Claim Claim
	Proof []byte
}

func validIdentity(i Identity) bool {
	return i.Device != "" && i.Member != "" && len(i.Device) <= 64 && len(i.Member) <= 64 && len(i.Key) == ed25519.PublicKeySize
}

func claimData(invite Invite, peer Identity) []byte {
	return []byte("SamenThuis/peerprobe/claim/1\n" + encode(struct {
		Invite Invite
		Peer   Identity
	}{invite, peer}))
}

func grantData(claim Claim) []byte {
	return []byte("SamenThuis/peerprobe/grant/1\n" + encode(claim))
}

func makeClaim(invite Invite, peer Identity, key ed25519.PrivateKey) Claim {
	return Claim{Invite: invite, Peer: peer, Proof: ed25519.Sign(key, claimData(invite, peer))}
}

func pairedPeer(tx *sql.Tx) (Identity, error) {
	var raw sql.NullString
	var peer Identity
	if err := tx.QueryRow("select peer from identity").Scan(&raw); err != nil {
		return peer, err
	}
	if raw.Valid {
		err := json.Unmarshal([]byte(raw.String), &peer)
		return peer, err
	}
	return peer, nil
}

func (r *Replica) offer(now time.Time) (Invite, error) {
	nonce, err := randomID()
	if err != nil {
		return Invite{}, err
	}
	invite := Invite{House: r.house, Host: r.self, Nonce: nonce, Expires: now.Add(5 * time.Minute).Unix()}
	_, err = r.db.Exec("insert into invitation(nonce,expires) values(?,?)", nonce, invite.Expires)
	return invite, err
}

func (r *Replica) accept(c Claim, now time.Time, key ed25519.PrivateKey) (Grant, error) {
	invite := c.Invite
	if invite.House != r.house || encode(invite.Host) != encode(r.self) || now.Unix() >= invite.Expires ||
		!validIdentity(c.Peer) || c.Peer.Device == r.self.Device || c.Peer.Member == r.self.Member ||
		bytes.Equal(c.Peer.Key, r.self.Key) || len(key) != ed25519.PrivateKeySize || !bytes.Equal(key.Public().(ed25519.PublicKey), r.self.Key) ||
		!ed25519.Verify(c.Peer.Key, claimData(invite, c.Peer), c.Proof) {
		return Grant{}, errPair
	}
	tx, err := r.db.Begin()
	if err != nil {
		return Grant{}, err
	}
	defer tx.Rollback()
	peer, err := pairedPeer(tx)
	if err != nil {
		return Grant{}, err
	}
	if peer.Device != "" {
		return Grant{}, errPair
	}
	result, err := tx.Exec("update invitation set consumed=1 where nonce=? and expires=? and not consumed", invite.Nonce, invite.Expires)
	if err != nil {
		return Grant{}, err
	}
	count, err := result.RowsAffected()
	if err != nil {
		return Grant{}, err
	}
	if count != 1 {
		return Grant{}, errPair
	}
	if _, err = tx.Exec("update identity set peer=?", encode(c.Peer)); err != nil {
		return Grant{}, err
	}
	if err = tx.Commit(); err != nil {
		return Grant{}, err
	}
	return Grant{Claim: c, Proof: ed25519.Sign(key, grantData(c))}, nil
}

func join(path string, invite Invite, local Identity, g Grant, now time.Time) (*Replica, error) {
	if now.Unix() >= invite.Expires || !validIdentity(invite.Host) || encode(invite) != encode(g.Claim.Invite) ||
		encode(local) != encode(g.Claim.Peer) || !ed25519.Verify(invite.Host.Key, grantData(g.Claim), g.Proof) {
		return nil, errPair
	}
	return create(path, invite.House, local, &invite.Host)
}
