<template>
	<view class="page">
		<!-- Animated orbs -->
		<view class="orb orb-1"></view>
		<view class="orb orb-2"></view>

		<!-- Header -->
		<view class="header">
			<text class="header-title">加入社团</text>
			<text class="header-link" @click="handleLogout">退出登录</text>
		</view>

		<scroll-view class="scroll-content" scroll-y>
			<!-- My Clubs -->
			<view class="glass-card" style="--d: 0" v-if="myClubs.length > 0">
				<view class="card-badge mine">我的社团</view>
				<view class="club-list">
					<view class="club-item" v-for="(mc, i) in myClubs" :key="mc.clubId" @click="goToClub(mc.clubId)">
						<view class="club-item-left">
							<view class="club-name-row">
								<text class="club-item-name">{{ mc.clubName }}</text>
								<text class="club-name-edit" @click.stop="openNameEditor(mc.clubId)">✎</text>
							</view>
							<text class="club-invite" v-if="mc.role === '社长'">邀请码：{{ mc.inviteCode }}</text>
							<text class="club-nickname" v-if="mc.nickname">昵称：{{ mc.nickname }}</text>
						</view>
						<text class="role-badge" :class="mc.role === '社长' ? 'leader' : 'member'">{{ mc.role }}</text>
						<text class="club-arrow">›</text>
					</view>
				</view>
			</view>

			<!-- Join Card -->
			<view class="glass-card" style="--d: 1">
				<view class="card-badge">加入</view>
				<text class="card-title">通过邀请码加入</text>
				<view class="form-group">
					<label class="form-label">邀请码</label>
					<view class="input-wrap">
						<text class="input-icon">🔑</text>
						<input class="form-input" type="text" v-model="inviteCode" placeholder="输入邀请码（如 123456）" />
					</view>
				</view>
				<button class="btn btn-primary" @click="handleJoinClub">加入社团</button>
			</view>

			<!-- Create Card -->
			<view class="glass-card with-delay" style="--d: 2">
				<view class="card-badge create">创建</view>
				<text class="card-title">创建新社团</text>
				<view class="form-group">
					<label class="form-label">社团名称</label>
					<view class="input-wrap">
						<text class="input-icon">🏛</text>
						<input class="form-input" type="text" v-model="clubName" placeholder="输入社团名称" />
					</view>
				</view>
				<view class="form-group">
					<label class="form-label">月预算</label>
					<view class="input-wrap">
						<text class="input-icon">💰</text>
						<input class="form-input" type="number" v-model="clubBudget" placeholder="月预算金额" />
					</view>
				</view>
				<view class="form-group">
					<label class="form-label">校方验证码</label>
					<view class="input-wrap">
						<text class="input-icon">✓</text>
						<input class="form-input" type="text" v-model="schoolCode" placeholder="输入校方验证码（如 888888）" />
					</view>
				</view>
				<button class="btn btn-success" @click="handleCreateClub">创建社团</button>
			</view>
		</scroll-view>
		<!-- Name Editor Modal -->
		<view class="modal-overlay" :class="{ active: showNameModal }" @click="closeNameEditor">
			<view class="modal-content" @click.stop>
				<text class="modal-title">设置社团昵称</text>
				<text class="modal-desc">设置你在该社团中显示的名称</text>
				<input class="modal-input" type="text" v-model="nameEditValue" placeholder="输入昵称" />
				<view class="modal-actions">
					<view class="btn btn-ghost" @click="closeNameEditor">取消</view>
					<view class="btn btn-primary" @click="saveNickname">保存</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import store from '@/utils/store'

	export default {
		data() {
			return {
				inviteCode: '',
				clubName: '',
				clubBudget: 5000,
				schoolCode: '',
				currentUser: null,
				showNameModal: false,
				nameEditValue: "",
				nameEditClubId: null,
				dataVersion: 0
			}
		},
		computed: {
			myClubs() {
				this.dataVersion
				if (!this.currentUser) return []
				const myMems = store.DB.members().filter(m => m.userId === this.currentUser.id && m.status !== 1)
				const clubs = store.DB.clubs()
				return myMems.map(m => {
					const club = clubs.find(c => c.id === m.clubId)
					return {
						clubId: m.clubId,
						clubName: club ? club.name : '(已解散)',
						role: m.role,
						joinedAt: m.joinedAt,
						inviteCode: club ? club.inviteCode : "",
						nickname: m.nickname || "",
					}
				})
			},
		},
		onLoad() {
			this.loadUser()
		},
		onShow() {
			// onShow不重复加载
		},
		methods: {
			async loadUser() {
				try {
					const savedId = uni.getStorageSync('currentStudentId')
					if (!savedId) {
						uni.redirectTo({ url: '/pages/index/index' })
						return
					}
					// 从云端加载数据到缓存
					await store.DB.loadAll(savedId)
					const users = store.DB.users()
					this.currentUser = users.find(u => u.id === savedId)
					if (!this.currentUser) {
						uni.redirectTo({ url: '/pages/index/index' })
						return
					}
				} catch (e) {
					uni.redirectTo({ url: '/pages/index/index' })
				}
			},
			handleLogout() {
				uni.removeStorageSync('currentStudentId')
				uni.removeStorageSync('hasMemberships')
				uni.removeStorageSync('currentClubId')
				uni.redirectTo({ url: '/pages/index/index' })
			},
			goToClub(clubId) {
				uni.setStorageSync('currentClubId', clubId)
				uni.redirectTo({ url: '/pages/main/main' })
			},
			async handleJoinClub() {
				const code = this.inviteCode.trim()
				if (!code) {
					uni.showToast({ title: '请输入邀请码', icon: 'none' })
					return
				}
				if (!this.currentUser) return
				const cu = this.currentUser

				try {
					const co = store.getStudentCo()

					// 查找社团
					const clubRes = await co.findClubByInviteCode(code)
					if (clubRes.errCode !== 0) {
						uni.showToast({ title: clubRes.errMsg || '邀请码无效', icon: 'none' })
						return
					}
					const club = clubRes.data

					// 检查是否已是成员（从缓存校验）
					const myMems = store.DB.members().filter(m => m.userId === cu.id && m.status !== 1)
					if (myMems.some(m => m.clubId === club.id)) {
						uni.showToast({ title: '您已在该社团中', icon: 'none' })
						return
					}

					// 创建入社申请
					const reqRes = await co.createRequest({
						clubId: club.id,
						userId: cu.id,
						userName: cu.displayName || cu.username,
						reason: '申请加入社团'
					})
					if (reqRes.errCode !== 0) {
						uni.showToast({ title: reqRes.errMsg || '申请失败', icon: 'none' })
						return
					}

					// 通知社长（从 club-members 缓存查找社长）
					const clubMembers = store.DB.members().filter(m => m.clubId === club.id && m.status !== 1 && m.role === '社长')
					const users = store.DB.users()
					for (const cm of clubMembers) {
						const leader = users.find(u => u.id === cm.userId)
						if (leader) {
							await co.createMessage({
								userId: leader.id,
								clubId: club.id,
								title: '新入社申请',
								content: `用户 ${cu.displayName || cu.username} 申请加入 ${club.name}`
							})
						}
					}

					// 刷新缓存
					await store.DB.loadAll(cu.id)
					this.currentUser = store.DB.users().find(u => u.id === cu.id)
					this.dataVersion++

					uni.showToast({ title: '申请已提交，请等待社长审批', icon: 'none' })
					this.inviteCode = ''
				} catch (e) {
					uni.showToast({ title: '网络错误，请重试', icon: 'none' })
				}
			},
			async handleCreateClub() {
				const name = this.clubName.trim()
				const budget = parseFloat(this.clubBudget) || 5000
				const code = this.schoolCode.trim()

				if (!name) {
					uni.showToast({ title: '请输入社团名称', icon: 'none' })
					return
				}
				if (code !== store.SCHOOL_CODE) {
					uni.showToast({ title: '校方验证码错误，无法创建社团', icon: 'none' })
					return
				}
				if (!this.currentUser) return
				const cu = this.currentUser

				try {
					const co = store.getStudentCo()

					// 创建社团
					const inviteCodeStr = Math.random().toString(36).substring(2, 8).toUpperCase()
					const clubRes = await co.createClub({
						name,
						budget: Math.round(budget * 100), // 转为分
						inviteCode: inviteCodeStr,
						createdBy: cu.id
					})
					if (clubRes.errCode !== 0) {
						uni.showToast({ title: clubRes.errMsg || '创建失败', icon: 'none' })
						return
					}
					const club = clubRes.data

					// 添加创建者为社长
					await co.addMember({
						clubId: club.id,
						userId: cu.id,
						role: '社长'
					})

					// 记录日志
					await co.createLog({
						clubId: club.id,
						operatorName: cu.displayName || cu.username,
						action: '创建社团',
						target: name
					})

					// 刷新缓存
					await store.DB.loadAll(cu.id)
					this.currentUser = store.DB.users().find(u => u.id === cu.id)
					this.dataVersion++

					uni.setStorageSync('currentClubId', club.id)
					uni.setStorageSync('hasMemberships', 'true')
					uni.showToast({ title: '社团创建成功！邀请码：' + inviteCodeStr, icon: 'none' })
					setTimeout(() => {
						uni.redirectTo({ url: '/pages/main/main' })
					}, 800)

				} catch (e) {
					uni.showToast({ title: '网络错误，请重试', icon: 'none' })
				}
			},
			openNameEditor(clubId) {
				const mc = this.myClubs.find(m => m.clubId === clubId)
				if (!mc) return
				this.nameEditClubId = clubId
				this.nameEditValue = mc.nickname || ""
				this.showNameModal = true
			},
			closeNameEditor() {
				this.showNameModal = false
				this.nameEditClubId = null
				this.nameEditValue = ""
			},
			async saveNickname() {
				if (!this.nameEditClubId || !this.currentUser) return
				const cu = this.currentUser

				try {
					const co = store.getStudentCo()
					await co.updateMember(this.nameEditClubId, cu.id, { nickname: this.nameEditValue.trim() || '' })

					// 刷新缓存
					await store.DB.loadAll(cu.id)
					this.currentUser = store.DB.users().find(u => u.id === cu.id)
					this.dataVersion++
				} catch (e) {
					uni.showToast({ title: '保存失败', icon: 'none' })
				}

				this.closeNameEditor()
			},
		}
	}
</script>

<style>
	/* ===== BASE ===== */
	.page {
		display: flex;
		flex-direction: column;
		height: 100vh;
		background: #07070d;
		position: relative;
		overflow: hidden;
	}

	/* ===== ORBS ===== */
	.orb {
		position: absolute;
		border-radius: 50%;
		filter: blur(80px);
		opacity: 0.3;
		pointer-events: none;
	}
	.orb-1 {
		width: 300px;
		height: 300px;
		background: #06d6a0;
		top: -100px;
		right: -100px;
		animation: orbFloat 10s ease-in-out infinite;
	}
	.orb-2 {
		width: 250px;
		height: 250px;
		background: #2563eb;
		bottom: -80px;
		left: -80px;
		animation: orbFloat 12s ease-in-out infinite;
		animation-delay: -5s;
	}
	@keyframes orbFloat {
		0%, 100% { transform: translate(0, 0) scale(1); }
		33% { transform: translate(40px, -30px) scale(1.1); }
		66% { transform: translate(-30px, 20px) scale(0.9); }
	}

	/* ===== HEADER ===== */
	.header {
		background: transparent;
		padding: 48px 24px 16px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		position: relative;
		z-index: 2;
		animation: headerIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	@keyframes headerIn {
		from { opacity: 0; transform: translateY(-12px); }
		to { opacity: 1; transform: translateY(0); }
	}
	.header-title {
		font-size: 24px;
		font-weight: 800;
		color: #fff;
		letter-spacing: 1px;
	}
	.header-link {
		color: rgba(255, 255, 255, 0.4);
		font-size: 13px;
		padding: 6px 12px;
		border-radius: 8px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		transition: all 0.25s ease;
	}
	.header-link:active {
		background: rgba(255, 255, 255, 0.06);
	}

	/* ===== SCROLL ===== */
	.scroll-content {
		flex: 1;
		min-height: 0;
		padding: 16px;
		padding-top: 8px;
		box-sizing: border-box;
		position: relative;
		z-index: 1;
	}

	/* ===== GLASS CARD ===== */
	.glass-card {
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 20px;
		padding: 24px;
		margin-bottom: 16px;
		animation: cardIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.15s + 0.1s);
		position: relative;
	}
	@keyframes cardIn {
		from { opacity: 0; transform: translateY(20px); }
		to { opacity: 1; transform: translateY(0); }
	}
	.card-badge {
		display: inline-block;
		font-size: 11px;
		font-weight: 700;
		color: #06d6a0;
		background: rgba(6, 214, 160, 0.12);
		padding: 3px 10px;
		border-radius: 6px;
		letter-spacing: 1px;
		margin-bottom: 12px;
		text-transform: uppercase;
	}
	.card-badge.create {
		color: #f59e0b;
		background: rgba(245, 158, 11, 0.12);
	}
	.card-badge.mine {
		color: #3b82f6;
		background: rgba(59, 130, 246, 0.12);
	}
	.card-title {
		font-size: 17px;
		font-weight: 700;
		color: #fff;
		margin-bottom: 20px;
	}

	/* ===== CLUB LIST ===== */
	.club-list {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.club-item {
		display: flex;
		align-items: center;
		padding: 14px 12px;
		background: rgba(255, 255, 255, 0.03);
		border-radius: 12px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		transition: all 0.2s ease;
	}
	.club-item:active {
		background: rgba(255, 255, 255, 0.06);
	}
	.club-item-left {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
	}
	.club-item-name {
		font-size: 14px;
		font-weight: 600;
		color: #fff;
	}
	.club-invite {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.4);
		margin-top: 4px;
	}
	.club-arrow {
		color: rgba(255, 255, 255, 0.15);
		font-size: 20px;
		font-weight: 300;
		margin-left: 8px;
	}

	/* ===== CLUB NAME ROW ===== */
	.club-name-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.club-name-edit {
		font-size: 14px;
		opacity: 0.4;
		padding: 2px 4px;
		transition: opacity 0.2s;
	}
	.club-name-edit:active {
		opacity: 0.8;
	}
	.club-nickname {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.35);
		margin-top: 2px;
	}

	/* ===== MODAL ===== */
	.modal-overlay {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.6);
		z-index: 100;
		display: flex;
		align-items: center;
		justify-content: center;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.3s ease;
	}
	.modal-overlay.active {
		opacity: 1;
		pointer-events: auto;
	}
	.modal-content {
		background: #1a1a2e;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		padding: 24px;
		width: 300px;
		max-width: 85vw;
	}
	.modal-title {
		font-size: 17px;
		font-weight: 700;
		color: #fff;
		display: block;
		margin-bottom: 4px;
	}
	.modal-desc {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.4);
		display: block;
		margin-bottom: 16px;
	}
	.modal-input {
		background: rgba(255, 255, 255, 0.05);
		border: 1.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 10px;
		padding: 0 14px;
		height: 44px;
		font-size: 15px;
		color: #fff;
		width: 100%;
		box-sizing: border-box;
	}
	.modal-input:focus {
		border-color: rgba(6, 214, 160, 0.4);
	}
	.modal-actions {
		display: flex;
		gap: 10px;
		margin-top: 20px;
	}
	.modal-actions .btn {
		flex: 1;
		margin: 0;
	}
	.btn-ghost {
		background: rgba(255, 255, 255, 0.06);
		color: rgba(255, 255, 255, 0.7);
	}
	/* ===== FORM ===== */
	.form-group {
		margin-bottom: 16px;
	}
	.form-label {
		display: block;
		font-size: 12px;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.45);
		margin-bottom: 8px;
		letter-spacing: 0.5px;
		text-transform: uppercase;
	}
	.input-wrap {
		display: flex;
		align-items: center;
		background: rgba(255, 255, 255, 0.04);
		border: 1.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		padding: 0 14px;
		height: 48px;
		transition: all 0.3s ease;
	}
	.input-wrap:focus-within {
		border-color: rgba(6, 214, 160, 0.4);
		box-shadow: 0 0 0 4px rgba(6, 214, 160, 0.06);
	}
	.input-icon {
		font-size: 15px;
		margin-right: 10px;
		opacity: 0.5;
	}
	.form-input {
		flex: 1;
		padding: 0;
		border: none;
		border-radius: 0;
		font-size: 15px;
		background: transparent;
		color: #fff;
		height: 48px;
		line-height: 48px;
		outline: none;
	}
	.form-input::placeholder {
		color: rgba(255, 255, 255, 0.2);
	}

	/* ===== BUTTONS ===== */
	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		padding: 0;
		border: none;
		border-radius: 12px;
		font-size: 15px;
		font-weight: 700;
		height: 50px;
		letter-spacing: 2px;
		transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
		position: relative;
		overflow: hidden;
		margin-top: 4px;
	}
	.btn:active {
		transform: scale(0.97);
	}
	.btn-primary {
		background: linear-gradient(135deg, #06d6a0, #059669);
		color: #fff;
		box-shadow: 0 4px 24px rgba(6, 214, 160, 0.25);
	}
	.btn-success {
		background: linear-gradient(135deg, #f59e0b, #d97706);
		color: #fff;
		box-shadow: 0 4px 24px rgba(245, 158, 11, 0.25);
	}

	/* ===== ROLE BADGE ===== */
	.role-badge {
		display: inline-block;
		font-size: 10px;
		font-weight: 700;
		padding: 3px 10px;
		border-radius: 6px;
		letter-spacing: 0.5px;
		flex-shrink: 0;
	}
	.role-badge.leader {
		background: rgba(6, 214, 160, 0.12);
		color: #06d6a0;
	}
	.role-badge.member {
		background: rgba(255, 255, 255, 0.06);
		color: rgba(255, 255, 255, 0.5);
	}
</style>
