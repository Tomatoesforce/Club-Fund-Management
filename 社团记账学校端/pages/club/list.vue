<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索社团名称" />
				<button class="uni-button hide-on-phone" type="default" size="mini" @click="search">搜索</button>
				<button class="uni-button" type="primary" size="mini" @click="navigateTo('./edit')">新增社团</button>
				<button class="uni-button" type="warn" size="mini" :disabled="!selectedIndexs.length" @click="delTable">批量删除</button>
				<download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData"
					:type="exportExcel.type" :name="exportExcel.filename">
					<button class="uni-button" type="primary" size="mini">导出Excel</button>
				</download-excel>
			</view>
		</view>
		<view style="padding: 12px 15px; background: #fff; border-bottom: 1px solid #ebeef5; font-size: 16px; font-weight: 600; color: #333;">社团管理</view>
		<view class="uni-container">
			<unicloud-db ref="udb" collection="club-clubs" :where="where" page-data="replace"
				:orderby="orderby" :getcount="true" :page-size="options.pageSize"
				:page-current="options.pageCurrent" v-slot:default="{ data, pagination, loading, error, options: dbOptions }"
				loadtime="manual" @load="onqueryload">
				<uni-table ref="table" :loading="loading" border stripe type="selection" @selection-change="selectionChange">
					<uni-tr>
						<uni-th align="center" sortable @sort-change="sortChange($event, 'name')">社团名称</uni-th>
						<uni-th align="center">社团ID</uni-th>
						<uni-th align="center">邀请码</uni-th>
						<uni-th align="center" sortable @sort-change="sortChange($event, 'budget')">月预算(元)</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata"
							@filter-change="filterChange($event, 'status')">状态</uni-th>
						<uni-th align="center">创建者</uni-th>
						<uni-th align="center" sortable @sort-change="sortChange($event, 'createdAt')">创建时间</uni-th>
						<uni-th align="center">操作</uni-th>
					</uni-tr>
					<uni-tr v-for="(item,index) in data" :key="index">
						<uni-td align="center">{{item.name}}</uni-td>
						<uni-td align="center">{{item._id}}</uni-td>
						<uni-td align="center">{{item.inviteCode}}</uni-td>
						<uni-td align="center">{{item.budget ? (item.budget / 100).toFixed(2) : '0.00'}}</uni-td>
						<uni-td align="center">{{item.statusText}}</uni-td>
						<uni-td align="center">{{getCreatorName(item)}}</uni-td>
						<uni-td align="center">
							<uni-dateformat :threshold="[0, 0]" :date="item.createdAt"></uni-dateformat>
						</uni-td>
						<uni-td align="center">
							<view class="uni-group">
								<button @click="navigateTo('./detail?id=' + item._id, false)" class="uni-button" size="mini" type="primary">详情</button>
								<button @click="navigateTo('./edit?id=' + item._id, false)" class="uni-button" size="mini" type="primary">编辑</button>
								<button @click="confirmDelete(item._id)" class="uni-button" size="mini" type="warn">删除</button>
							</view>
						</uni-td>
					</uni-tr>
				</uni-table>
				<view class="uni-pagination-box">
					<uni-pagination show-icon show-page-size :page-size="pagination.size" v-model="pagination.current"
						:total="pagination.count" @change="onPageChanged" @pageSizeChange="changeSize" />
				</view>
			</unicloud-db>
		</view>
	</view>
</template>

<script>
const dbOrderBy = 'createdAt desc'
const pageSize = 20
const pageCurrent = 1

const orderByMapping = { "ascending": "asc", "descending": "desc" }

export default {
	data() {
		return {
			query: '',
			where: '',
			orderby: dbOrderBy,
			selectedIndexs: [],
			options: {
				pageSize,
				pageCurrent,
				filterData: {
					"status_localdata": [
						{ "text": "启用", "value": 0, "checked": true },
						{ "text": "禁用", "value": 1 }
					]
				}
			},
			exportExcel: {
				filename: "club-clubs.xls",
				type: "xls",
				fields: { "社团名称": "name", "邀请码": "inviteCode", "月预算": "budget", "状态": "status", "创建时间": "createdAt" }
			},
			exportExcelData: [],
			nameMap: {}
		}
	},
	onReady() { this.$refs.udb.loadData() },
	methods: {
		onqueryload(data) {
			const statusTexts = { 0: '启用', 1: '禁用' }
			for (const item of data) {
				item.createdAt = this.$formatDate(item.createdAt)
				item.statusText = statusTexts[item.status] || item.status
			}
			this.exportExcelData = data
			this.loadEnrichment(data)
		},
		getWhere() {
			const query = this.query.trim()
			if (!query) return ''
			return { name: new RegExp(query, 'i') }
		},
		search() {
			this.where = this.getWhere()
			this.$nextTick(() => this.loadData())
		},
		loadData(clear = true) { this.$refs.udb.loadData({ clear }) },
		onPageChanged(e) {
			this.selectedIndexs.length = 0
			this.$refs.table.clearSelection()
			this.$refs.udb.loadData({ current: e.current })
		},
		changeSize(pageSize) {
			this.options.pageSize = pageSize
			this.options.pageCurrent = 1
			this.$nextTick(() => this.loadData())
		},
		navigateTo(url, clear) {
			uni.navigateTo({ url, events: { refreshData: () => { this.loadData(clear) } } })
		},
		selectedItems() {
			let dataList = this.$refs.udb.dataList
			return this.selectedIndexs.map(i => dataList[i]._id)
		},
		delTable() {
			this.$refs.udb.remove(this.selectedItems(), { success: () => { this.$refs.table.clearSelection() } })
		},
		selectionChange(e) { this.selectedIndexs = e.detail.index },
		confirmDelete(id) {
			this.$refs.udb.remove(id, { success: () => { this.$refs.table.clearSelection() } })
		},
		sortChange(e, name) {
			if (e.order) { this.orderby = name + ' ' + orderByMapping[e.order] }
			else { this.orderby = '' }
			this.$refs.table.clearSelection()
			this.$nextTick(() => this.$refs.udb.loadData())
		},
		filterChange(e, name) {
			this._filter = this._filter || {}
			this._filter[name] = { type: e.filterType, value: e.filter }
			this.where = this._filter[name].value ? { [name]: this._filter[name].value[0] } : ''
			this.$nextTick(() => this.$refs.udb.loadData())
		},
		async loadEnrichment(data) {
			try {
				const clubCo = uniCloud.importObject('club-co')
				const ids = [...new Set(data.map(i => i.createdBy).filter(Boolean))]
				if (ids.length) {
					this.nameMap = await clubCo.lookupStudents(ids)
				}
			} catch (e) { console.error('loadEnrichment', e) }
		},
		getCreatorName(item) {
			return this.nameMap[item.createdBy] || item.createdBy || '-'
		}
	}
}
</script>

<style lang="scss">
.uni-group .uni-button { margin-left: 8px; }
</style>
